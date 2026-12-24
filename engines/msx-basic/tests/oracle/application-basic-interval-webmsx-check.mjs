// Isolated MSX1 PAL/WebMSX observation of INTERVAL. No user session/audio.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[key])throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
 const source=String.raw`NEW
10 ON ERROR GOTO 300
20 ON INTERVAL=0 GOSUB 400:POKE &HC100,1
30 ON INTERVAL=-1 GOSUB 400:POKE &HC101,1
40 ON INTERVAL=65535 GOSUB 400:POKE &HC102,1
50 ON INTERVAL=65536 GOSUB 400:POKE &HC103,1
60 ON INTERVAL=1 GOSUB 400:INTERVAL ON
70 FOR I=1 TO 300:NEXT I
80 INTERVAL STOP:POKE &HC104,K
90 FOR I=1 TO 300:NEXT I
100 POKE &HC105,K:INTERVAL ON
110 FOR I=1 TO 300:NEXT I
120 INTERVAL OFF:POKE &HC106,K
130 FOR I=1 TO 300:NEXT I
140 POKE &HC107,K:POKE &HC1F0,1:END
300 POKE &HC110+((ERL-20)/10),ERR:RESUME NEXT
400 K=K+1:RETURN
RUN`.replace(/\n/g,'\r')+'\r';
 await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');bus.write(0xc1f0,0);m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:[...rom]});
 let observed;
 for(let step=0;step<300;step++) {
  observed=await page.evaluate(()=>{const m=WMSX.room.machine;for(let i=0;i<50;i++)m.videoClockPulse();const b=m.eval('bus');return {marker:b.read(0xc1f0),line:b.read(0xf41c)|(b.read(0xf41d)<<8),result:Array.from({length:15},(_,i)=>b.read(0xc100+i)),errors:Array.from({length:5},(_,i)=>b.read(0xc110+i))};});
  if(observed.marker===1)break;
 }
 console.log('INTERVAL MSX1 PAL observation:',JSON.stringify(observed));assert.equal(observed.marker,1,'Program did not finish');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
