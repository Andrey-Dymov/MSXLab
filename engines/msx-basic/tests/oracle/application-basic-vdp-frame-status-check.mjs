// Real MSX1 BIOS/VDP interrupt status versus the experimental frame model.
// Separate headless WebMSX instance; paths to ROM and tools are supplied by env.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {runApplicationBasicAsync} from '../../src/experiments/application-basic/runtime.mjs';

for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  await page.waitForFunction(()=>{const v=WMSX.room.machine.vdp;return String.fromCharCode(...v.eval('vram.slice(layoutTableAddress,layoutTableAddress+960)')).includes('Enter date');},{timeout:30000});
  await page.evaluate(()=>WMSX.room.machine.eval('bios').getKeyboardExtension().typeString('\r'));
  await page.waitForTimeout(3000);
  const source='10 SCREEN 2:VPOKE &H3800,255:PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),3,0\r'+
    '20 FOR I=1 TO 200:NEXT I\r30 POKE &HC000,VDP(8):POKE &HC001,VDP(8)\r'+
    '40 PUT SPRITE 1,(30,10),3,0:FOR I=1 TO 200:NEXT I\r'+
    '50 POKE &HC002,VDP(8):POKE &HC003,VDP(8):POKE &HC004,17:END\rRUN\r';
  await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4173;i<=0x41b3;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:Array.from(rom)});
  await page.waitForFunction(()=>WMSX.room.machine.eval('bus').read(0xc004)===17,{timeout:30000});
  const original=await page.evaluate(()=>{const b=WMSX.room.machine.eval('bus');return Array.from({length:4},(_,i)=>b.read(0xc000+i));});
  assert.deepEqual(original,[191,191,159,159]);
  let time=0;
  const local='10 SCREEN 2:VPOKE &H3800,255:PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),3,0\n'+
    '20 FOR I=1 TO 200:NEXT I\n30 PRINT VDP(8);VDP(8)\n'+
    '40 PUT SPRITE 1,(30,10),3,0:FOR I=1 TO 200:NEXT I\n50 PRINT VDP(8);VDP(8):END';
  const output=await runApplicationBasicAsync(local,{}, {now:()=>time,sliceSize:4,yieldControl:async()=>{time+=20;}});
  const actual=(output.match(/\d+/g)??[]).map(Number);
  assert.deepEqual(actual,original);
  console.log(`ROM/JS STATFL ${original.join(',')}: full byte matches during collision and after separation`);
} finally {
  if(browser)await browser.close();await new Promise(r=>server.close(r));
}
