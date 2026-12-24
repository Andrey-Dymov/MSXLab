// Isolated synthetic Disk BASIC BLOAD probe. No user disk or emulator is touched.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="DISKA";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);
 await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 await page.waitForTimeout(5000);
 const setup=await page.evaluate(({expected})=>{
  const m=WMSX.room.machine,bios=m.eval('bios');
  // Disk BASIC may temporarily select its slot in the CPU address space; read
  // the actual BIOS slot, not the current CPU mapping, for the full check.
  for(let i=0x4000;i<0x8000;i++)if(bios.read(i)!==expected[i])return {error:'ROM mismatch',address:i};
  const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return {error:'Disk BASIC interface not connected'};
  const files=[{name:'GOOD.SC2',content:Uint8Array.of(0xfe,0,1,2,1,0,0,0xa1,0xb2,0xc3)},
   {name:'SHORT.SC2',content:Uint8Array.of(0xfe,0,1,2,1,0,0,0xa1)},
   {name:'BAD.SC2',content:Uint8Array.of(0xfd,0,1,2,1,0,0,0xa1,0xb2,0xc3)}];
  const inserted=socket.getDrive().loadAsDiskFromFiles(0,'Probe',files,false);
  m.eval('bios').getKeyboardExtension().typeString('\r\r');return {ok:!!inserted};
 },{expected:[...rom]});
 assert.equal(setup.ok,true,JSON.stringify(setup));await page.waitForTimeout(2500);
 const lines=[
  '10 SCREEN 2:ON ERROR GOTO 200',
  '20 N=0:BSAVE "REV.BIN",&HC302,&HC300:POKE &HC120+N,1',
  '30 N=1:BSAVE "HIGH.BIN",16384,16384,S:POKE &HC120+N,1',
  '40 N=2:BSAVE "EDGE.BIN",16383,16383,S:POKE &HC120+N,1',
  '50 N=3:BSAVE "RAMEND.BIN",&HFFFF,&HFFFF:POKE &HC120+N,1',
  '60 POKE &HC100,1:END',
  '200 POKE &HC110+N,ERR:RESUME NEXT'];
 const program=`NEW\r${lines.join('\r')}\rRUN\r`;
 await page.evaluate(({program})=>{const m=WMSX.room.machine,bus=m.eval('bus');bus.write(0xc100,0);for(let i=0;i<4;i++){bus.write(0xc110+i,0);bus.write(0xc120+i,0);}m.eval('bios').getKeyboardExtension().typeString(program);},{program});
 await page.waitForTimeout(5000);
 for(let i=0;i<120;i++){await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();});if(await page.evaluate(()=>WMSX.room.machine.eval('bus').read(0xc100)))break;}
 const row=await page.evaluate(()=>{
  const b=WMSX.room.machine.eval('bus');
  return {done:b.read(0xc100),line:b.read(0xf41c)|(b.read(0xf41d)<<8),
   errors:Array.from({length:4},(_,i)=>b.read(0xc110+i)),
   resumed:Array.from({length:4},(_,i)=>b.read(0xc120+i))};
 });
 console.log('BSAVE boundary PAL observation:',JSON.stringify(row));
 assert.equal(row.done,1,'PAL BASIC did not reach completion marker');

} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
