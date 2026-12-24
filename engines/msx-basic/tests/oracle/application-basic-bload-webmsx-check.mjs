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
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="DISKA";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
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
 const results=[];
 for(const name of ['GOOD.SC2','SHORT.SC2','BAD.SC2','MISSING.SC2']) {
  await page.evaluate(({name})=>{const m=WMSX.room.machine,bus=m.eval('bus');bus.write(0xc100,0);bus.write(0xc101,0);bus.write(0xc102,0);bus.write(0xc103,0);
   // Initialise the relevant VRAM to known non-zero values before each case.
   // This distinguishes EOF behaviour from bytes left by the preceding case.
   const program=`NEW\r10 ON ERROR GOTO 100:VPOKE &H100,119:VPOKE &H101,136:VPOKE &H102,153\r20 BLOAD"${name}",S\r30 POKE &HC101,VPEEK(&H100):POKE &HC102,VPEEK(&H101):POKE &HC103,VPEEK(&H102):POKE &HC100,1:END\r100 POKE &HC101,ERR:POKE &HC102,VPEEK(&H100):POKE &HC103,VPEEK(&H101):POKE &HC100,2:END\rRUN\r`;
   m.eval('bios').getKeyboardExtension().typeString(program);
  },{name});
  for(let i=0;i<120;i++){
   await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();});
   const done=await page.evaluate(()=>WMSX.room.machine.eval('bus').read(0xc100));if(done)break;
  }
  const row=await page.evaluate(({name})=>{const bus=WMSX.room.machine.eval('bus');return {name,done:bus.read(0xc100),value:bus.read(0xc101),second:bus.read(0xc102),third:bus.read(0xc103)};},{name});
  if(!row.done)throw Error(`BLOAD probe did not complete: ${name}`);results.push(row);
 }
 assert.deepEqual(results[0],{name:'GOOD.SC2',done:1,value:0xa1,second:0xb2,third:0xc3});
 assert.equal(results[3].done,2);assert.equal(results[3].value,53);
 console.log(JSON.stringify(results));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
