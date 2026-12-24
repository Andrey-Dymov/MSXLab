// Isolated MSX1 PAL/WebMSX observation of POINT. No user session/audio.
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
 // Test character, blank cell and edges separately in both text modes.
 const points=[[0,0],[1,0],[4,2],[5,7],[6,0],[8,0],[12,3],[16,0],[239,0],[255,0],[0,191],[0,192],[-1,0],[256,0]];
 let line=10; const program=['NEW'];
 for (const [mode,offset] of [[0,0],[1,points.length]]) {
  program.push(`${line} SCREEN ${mode}:COLOR 15,4,4:CLS:LOCATE 0,0:PRINT "A B";`);line+=10;
  program.push(`${line} ON ERROR GOTO 9000`);line+=10;
  for(const [index,[x,y]] of points.entries()) {
   const slot=offset+index;
   program.push(`${line} I=${slot}:POKE &HC100+I,254:A=POINT(${x},${y}):POKE &HC100+I,A+1`);line+=10;
  }
 }
 program.push(`${line} POKE &HC1F0,1:END`,'9000 POKE &HC140+I,ERR:RESUME NEXT','RUN');
 const source=program.join('\r')+'\r';
 await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');for(let i=0;i<28;i++){bus.write(0xc100+i,254);bus.write(0xc140+i,0);}bus.write(0xc1f0,0);m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:[...rom]});
 let observed;
 for(let step=0;step<300;step++) {
  observed=await page.evaluate(()=>{const m=WMSX.room.machine;for(let i=0;i<50;i++)m.videoClockPulse();const b=m.eval('bus');return {marker:b.read(0xc1f0),line:b.read(0xf41c)|(b.read(0xf41d)<<8),result:Array.from({length:28},(_,i)=>b.read(0xc100+i)),errors:Array.from({length:28},(_,i)=>b.read(0xc140+i))};});
  if(observed.marker===1)break;
 }
 console.log('POINT MSX1 PAL text observation:',JSON.stringify({points, ...observed}));assert.equal(observed.marker,1,'Program did not finish');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
