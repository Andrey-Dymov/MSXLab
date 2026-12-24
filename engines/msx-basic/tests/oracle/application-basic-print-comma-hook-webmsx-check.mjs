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
  const m=WMSX.room.machine,bios=m.eval('bios');for(let i=0x4000;i<0x8000;i++)if(bios.read(i)!==expected[i])return false;
  const files=[{name:'LEVEL.DAT',content:new TextEncoder().encode('LEVEL ONE\r\nLEVEL TWO\r\n')}];
  const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return false;
  const ok=socket.getDrive().loadAsDiskFromFiles(0,'Probe',files,false);bios.getKeyboardExtension().typeString('\r\r');return !!ok;
 },{expected:[...rom]});
 assert.equal(setup,true);await page.waitForTimeout(2500);
 const results=[];
 for(const name of ['TWOFILES']){
  await page.evaluate(({name})=>{const m=WMSX.room.machine,b=m.eval('bus');b.write(0xc1f0,0);b.write(0xc1f1,0);const init=name==='SHORT'?'OPEN "ROW.DAT" FOR OUTPUT AS #1':'OPEN "ROW.DAT" FOR OUTPUT AS #1:PRINT #1,"A";:OPEN "TWO.DAT" FOR OUTPUT AS #2:PRINT #2,"XX";';const write=name==='SHORT'?'PRINT #1,"A","B";':'PRINT #1,,"B";';const program=`NEW\r10 MAXFILES=2:ON ERROR GOTO 100\r20 ${init}\r30 POKE &HC1F0,1\r40 IF PEEK(&HC1F1)=0 THEN 40\r50 ${write}:POKE &HC1F0,2\r60 GOTO 60\r100 POKE &HC1F2,ERR:POKE &HC1F3,ERL:POKE &HC1F0,3:END\rRUN\r`;m.eval('bios').getKeyboardExtension().typeString(program);},{name});
  let phase=0;for(let i=0;i<120;i++){phase=await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();return m.eval('bus').read(0xc1f0);});if(phase)break;}if(phase!==1)throw Error(`setup ${name} phase ${phase}`);
  await page.evaluate(()=>{const b=WMSX.room.machine.eval('bus');b.write(0xc120,0);b.write(0xc121,0);b.write(0xc122,255);b.write(0xc123,0);const code=[0xf5,0xc5,0xd5,0xe5,0x2a,0x64,0xf8,0x22,0x20,0xc1,0x11,8,0,0x19,0x7e,0x32,0x22,0xc1,0x3a,0x23,0xc1,0x3c,0x32,0x23,0xc1,0xe1,0xd1,0xc1,0xf1,0xc9];for(let i=0;i<code.length;i++)b.write(0xc200+i,code[i]);b.write(0xff57,0xc3);b.write(0xff58,0);b.write(0xff59,0xc2);b.write(0xc1f1,1);});
  for(let i=0;i<120;i++){phase=await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();return m.eval('bus').read(0xc1f0);});if(phase!==1)break;}
  const row=await page.evaluate(()=>{const b=WMSX.room.machine.eval('bus');return {phase:b.read(0xc1f0),err:b.read(0xc1f2),line:b.read(0xc1f3),ptr:b.read(0xc120)|(b.read(0xc121)<<8),byte:b.read(0xc122),calls:b.read(0xc123)};});results.push({name,...row});
  await page.evaluate(()=>{const b=WMSX.room.machine.eval('bus');b.write(0xff57,0xc9);});if(row.phase!==2)throw Error(JSON.stringify(row));
 }
 console.log(JSON.stringify(results));

} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
