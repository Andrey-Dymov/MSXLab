// Synthetic repeated RESTORE to DATA lines, as used in LOGIC3.BAS and LABER.BAS.
// This compares execution after loading, without executing the original program.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[key])throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,0x20,0x0c,...word(address),0x2c,0x0f,n];
const text=s=>Array.from(s,c=>c.charCodeAt(0));
const restore=(line,varname)=>[0x8c,0x20,0x0e,...word(line),0x3a,0x87,0x20,...text(varname)];
const pokeVar=(address,varname)=>[0x98,0x20,0x0c,...word(address),0x2c,...text(varname)];
const bodies=[
 [10,restore(100,'A')],
 [20,restore(200,'B')],
 [30,restore(100,'C')],
 [40,[...pokeVar(0xc101,'A'),0x3a,...pokeVar(0xc102,'B'),0x3a,...pokeVar(0xc103,'C'),0x3a,...poke(0xc100,1),0x3a,0x81]],
 [100,[0x84,0x20,...text('11')]],
 [200,[0x84,0x20,...text('22')]],
];
let address=0x8001;const bytes=[0xff];for(const [line,body] of bodies){const next=address+5+body.length;bytes.push(...word(next),...word(line),...body,0);address=next;}bytes.push(0,0);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="DISKA";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(5000);
 const setup=await page.evaluate(({expected,bytes})=>{const m=WMSX.room.machine,bios=m.eval('bios');for(let i=0x4000;i<0x8000;i++)if(bios.read(i)!==expected[i])return {error:'ROM mismatch'};const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return {error:'Disk BASIC unavailable'};const ok=socket.getDrive().loadAsDiskFromFiles(0,'Synthetic',[{name:'PROBE.BAS',content:Uint8Array.from(bytes)}],false);bios.getKeyboardExtension().typeString('\r\r');return {ok:!!ok};},{expected:[...rom],bytes});assert.equal(setup.ok,true,JSON.stringify(setup));await page.waitForTimeout(2500);
 await page.evaluate(()=>{const m=WMSX.room.machine,b=m.eval('bus');for(let i=0;i<4;i++)b.write(0xc100+i,0);m.eval('bios').getKeyboardExtension().typeString('LOAD"PROBE.BAS"\rRUN\r');});
 let reference;for(let i=0;i<240;i++){reference=await page.evaluate(()=>{const m=WMSX.room.machine;for(let j=0;j<40;j++)m.videoClockPulse();const b=m.eval('bus');return Array.from({length:4},(_,k)=>b.read(0xc100+k));});if(reference[0]===1)break;}
 assert.equal(reference[0],1,'PAL timed out');
 const decoded=decodeTokenizedProgram(Uint8Array.from(bytes));const app=createMachine({dialect:'msx'});app.initialize();app.loadText(decoded.source);app.run({maxStatements:100});const actual=Array.from({length:4},(_,i)=>app.state.MEM[0xc100+i]);console.log(JSON.stringify({reference,actual}));assert.deepEqual(actual,reference);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
