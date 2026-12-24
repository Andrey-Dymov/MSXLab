// Silent MSX1 PAL differential for SWAP variables.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[key])throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(1500);
 const lines=[
 '10 T$="RETRO":Q=8:L=LEN(T$):ON ERROR GOTO 200',
 '20 A$=STRING$(Q-L," ")+T$:POKE &HC100,LEN(A$):POKE &HC101,ASC(A$)',
 '30 POKE &HC102,ASC(MID$(A$,4,1))',
 '40 B$=STRING$(6,CHR$(13)):POKE &HC103,LEN(B$):POKE &HC104,ASC(B$)',
 '50 C$=STRING$(1,CHR$(255)):POKE &HC105,ASC(C$)',
 '60 N=0:C$=STRING$(-1,"A")',
 '70 N=1:C$=STRING$(256,"A")',
 '80 POKE &HC1F0,1:END',
 '200 POKE &HC110+N,ERR:RESUME NEXT'];
 const source=`NEW\r${lines.join('\r')}\rRUN\r`;
 await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');for(let i=0;i<6;i++)bus.write(0xc100+i,0);for(let i=0;i<2;i++)bus.write(0xc110+i,0);bus.write(0xc1f0,0);m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:[...rom]});
 let reference;for(let i=0;i<300;i++){reference=await page.evaluate(()=>{const m=WMSX.room.machine;for(let j=0;j<50;j++)m.videoClockPulse();const b=m.eval('bus');return [b.read(0xc1f0),...Array.from({length:6},(_,k)=>b.read(0xc100+k)),...Array.from({length:2},(_,k)=>b.read(0xc110+k))];});if(reference[0]===1)break;}
 assert.equal(reference[0],1,'reference program timed out');
 const app=createMachine({dialect:'msx'});app.initialize();app.loadText(lines.join('\n'));app.run({maxStatements:500});const actual=[app.state.MEM[0xc1f0],...Array.from({length:6},(_,i)=>app.state.MEM[0xc100+i]),...Array.from({length:2},(_,i)=>app.state.MEM[0xc110+i])];
 console.log(JSON.stringify({reference,actual}));assert.deepEqual(actual,reference);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
