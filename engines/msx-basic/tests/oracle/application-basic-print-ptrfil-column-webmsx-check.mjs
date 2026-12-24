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
 for(const name of ['FCB']){
  await page.evaluate(({name})=>{const m=WMSX.room.machine,b=m.eval('bus');for(let i=0;i<32;i++)b.write(0xc100+i,0);
   const program=`NEW\r10 MAXFILES=2:ON ERROR GOTO 100\r20 OPEN "ROW.DAT" FOR OUTPUT AS #1:P=VARPTR(#1):POKE &HC110,PEEK(P+8)\r30 PRINT #1,"A";:POKE &HC111,PEEK(P+8):R=PEEK(&HF864)+256*PEEK(&HF865):POKE &HC119,PEEK(R+8):POKE &HC11A,-(R=P)\r40 PRINT #1,,"B";:POKE &HC112,PEEK(P+8)\r50 OPEN "TWO.DAT" FOR OUTPUT AS #2:Q=VARPTR(#2):POKE &HC113,PEEK(P+8):POKE &HC114,PEEK(Q+8)\r60 PRINT #2,"XX";:POKE &HC115,PEEK(P+8):POKE &HC116,PEEK(Q+8)\r70 PRINT #1,,"B";:POKE &HC117,PEEK(P+8):POKE &HC118,PEEK(Q+8):R=PEEK(&HF864)+256*PEEK(&HF865):POKE &HC11B,PEEK(R+8):POKE &HC11C,-(R=P)\r80 CLOSE:POKE &HC100,1:END\r100 POKE &HC104,ERR:POKE &HC106,ERL:POKE &HC100,2:END\rRUN\r`;
   m.eval('bios').getKeyboardExtension().typeString(program);
  },{name});
  let values;for(let i=0;i<120;i++){values=await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();const b=m.eval('bus');return Array.from({length:32},(_,i)=>b.read(0xc100+i));});if(values[0])break;}
  if(!values[0])throw Error(`Probe did not complete: ${name}`);results.push({name,values});
 }
 console.log(JSON.stringify(results));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
