// Isolated PAL comparison of the existing iLogic map resource. Never runs the
// original program, outputs the resource, or accesses a user's disk.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {execFileSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL,fileURLToPath} from 'node:url';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const archive=fileURLToPath(new URL('../../context/programs-msx-basic/plattysoft-msx.zip',import.meta.url));
const image=Uint8Array.from(execFileSync('unzip',['-p',archive,'MSX-develop/ilogic/playground/src/map_0_0.scr'],{maxBuffer:1048576}));
assert.deepEqual([...image.slice(0,7)],[254,0,24,255,25,0,0]);assert.equal(image.length,519);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="DISKA";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(5000);
 const ready=await page.evaluate(({expected,image})=>{const m=WMSX.room.machine,bios=m.eval('bios');for(let i=0x4000;i<0x8000;i++)if(bios.read(i)!==expected[i])return false;
  const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return false;
  const ok=socket.getDrive().loadAsDiskFromFiles(0,'Probe',[{name:'MAP_0_0.SCR',content:Uint8Array.from(image)}],false);bios.getKeyboardExtension().typeString('\r\r');return !!ok;
 },{expected:[...rom],image:[...image]});assert.equal(ready,true);await page.waitForTimeout(2500);
 const lines=['10 SCREEN 2:BLOAD "MAP_0_0.SCR",S','20 POKE &HC100,1:GOTO 20'];
 await page.evaluate(({source})=>{const m=WMSX.room.machine;m.eval('bus').write(0xc100,0);m.eval('bios').getKeyboardExtension().typeString(source);},{source:`NEW\r${lines.join('\r')}\rRUN\r`});
 let row;for(let i=0;i<300;i++){row=await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();const b=m.eval('bus');return {done:b.read(0xc100),line:b.read(0xf41c)|(b.read(0xf41d)<<8)};});if(row.done)break;}
 assert.equal(row.done,1,`PAL BLOAD did not finish: ${JSON.stringify(row)}`);
 const reference=await page.evaluate(()=>Array.from(WMSX.room.machine.eval('vdp').eval('vram.slice(0x1800,0x1a00)')));
 const app=createMachine({dialect:'msx',readFile:name=>name.toUpperCase()==='MAP_0_0.SCR'?image:null});app.initialize();app.loadText(lines.join('\n'));app.prepareRun();app.runSlice(3);assert.equal(app.state.MEM[0xc100],1,'application BLOAD did not finish');
 const actual=Array.from({length:0x200},(_,i)=>app.state.msxVideo.read(0x1800+i));
 const hash=bytes=>createHash('sha256').update(Uint8Array.from(bytes)).digest('hex');
 const payload=image.slice(7),hashes={resource:hash(payload),reference:hash(reference),application:hash(actual)};
 const compare=(a,b)=>{let count=0;const first=[];for(let i=0;i<a.length;i++)if(a[i]!==b[i]){count++;if(first.length<16)first.push({offset:i,left:a[i],right:b[i]});}return {count,first};};
 console.log(JSON.stringify({start:0x1800,size:0x200,marker:row,hashes,palVsResource:compare(reference,payload),appVsResource:compare(actual,payload)}));
 assert.equal(hashes.reference,hashes.resource,'PAL VRAM differs from resource');assert.equal(hashes.application,hashes.reference,'application VRAM differs from PAL');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
