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
  const files=[{name:'THREE1.DAT',content:new TextEncoder().encode('10 \n20\n30\n')},{name:'COMMA.DAT',content:new TextEncoder().encode('10,20\n')},{name:'THREE2.DAT',content:new TextEncoder().encode('10 \n20\n30')},{name:'STRING.DAT',content:new TextEncoder().encode('10 \nAB\n')}];
  const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return false;
  const ok=socket.getDrive().loadAsDiskFromFiles(0,'Probe',files,false);bios.getKeyboardExtension().typeString('\r\r');return !!ok;
 },{expected:[...rom]});
 assert.equal(setup,true);await page.waitForTimeout(2500);
 const results=[];
 for(const name of ['THREE1.DAT','COMMA.DAT','THREE2.DAT','STRING.DAT']){
  await page.evaluate(({name})=>{const m=WMSX.room.machine,b=m.eval('bus');for(let i=0;i<8;i++)b.write(0xc100+i,0);
   const program=`NEW\r10 ON ERROR GOTO 100\r20 OPEN "${name}" FOR INPUT AS #1\r30 INPUT #1,A:POKE &HC101,A\r40 ${name==='STRING.DAT'?'INPUT #1,B$:POKE &HC102,LEN(B$):IF LEN(B$)>0 THEN POKE &HC105,ASC(B$)':'INPUT #1,B:POKE &HC102,B'}\r50 INPUT #1,C:POKE &HC103,C:POKE &HC100,1:END\r100 POKE &HC104,ERR:POKE &HC106,ERL:POKE &HC100,2:END\rRUN\r`;
   m.eval('bios').getKeyboardExtension().typeString(program);
  },{name});
  let values;for(let i=0;i<120;i++){values=await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();const b=m.eval('bus');return Array.from({length:8},(_,i)=>b.read(0xc100+i));});if(values[0])break;}
  if(!values[0])throw Error(`Probe did not complete: ${name}`);results.push({name,values});
 }
 console.log(JSON.stringify(results));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
