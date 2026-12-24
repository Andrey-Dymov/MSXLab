// Compare 64 SCREEN 2 frames and VDP memory-port reads/writes against WebMSX.
// Uses only local paths from the environment, in a separate headless browser.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { createMsxVideo } from '../../src/experiments/application-basic/port6502/msx-video.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) {
  if (!process.env[name]) throw Error(`Missing ${name}`);
}
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  let seed=1234567;
  const rnd=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
  const r2=[0,1,2,3,6,7,8,9,15], r3=[0,1,31,63,127,128,129,160,255], r4=[0,1,2,3,4,5,6,7,7];
  const addresses=[0,0x3fff,0x4000,0x7fff,0xffff];
  const scenes=Array.from({length:64},()=>({seed:rnd(0xffffffff),regs:[2,224,r2[rnd(r2.length)],r3[rnd(r3.length)],r4[rnd(r4.length)],54,7,4]}));
  const reference=await page.evaluate(({scenes,addresses,rom})=>{
    const machine=WMSX.room.machine; machine.userPause(true,false);
    const vdp=machine.vdp, bus=machine.eval('bus');
    if(!vdp.eval('isV9918'))throw Error('Oracle is not TMS9918');
    for(let i=0x4173;i<=0x41b3;i++)if(bus.read(i)!==rom[i])throw Error('Different mapped ROM');
    return scenes.map((scene,index)=>{
      for(let i=0;i<8;i++){vdp.output99(scene.regs[i]);vdp.output99(0x80|i);}
      vdp.eval(`let seed=${scene.seed};for(let i=0;i<0x4000;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;vram[i]=seed>>>24;}vram[0x1b00]=208;`);
      for(const [i,address] of addresses.entries()){
        vdp.output99(address&255);vdp.output99(0x40|((address>>>8)&63));vdp.output98((index*17+i*31)&255);
      }
      const read=[];
      for(const address of addresses){vdp.output99(address&255);vdp.output99((address>>>8)&63);read.push(vdp.input98());}
      const frame=vdp.eval(`let hash=2166136261;debugModeSpritesHidden=false;bufferPosition=0;for(let y=0;y<192;y++){currentScanline=frameStartingActiveScanline+y;bufferPosition=0;renderLineModeG2();for(let x=0;x<256;x++)hash=Math.imul(hash^frameBackBuffer[8+horizontalAdjust+rightScrollPixels+x],16777619)>>>0;}({hash,palette:colorPalette.slice(0,16),mode:modeData.name});`);
      return {...frame,read};
    });
  },{scenes,addresses,rom:Array.from(rom)});
  for(const [index,scene] of scenes.entries()){
    const video=createMsxVideo();video.screen2();let state=scene.seed;
    for(let i=0;i<0x4000;i++){state=(Math.imul(state,1664525)+1013904223)>>>0;video.write(i,state>>>24);}
    video.write(0x1b00,208);
    scene.regs.forEach((value,i)=>video.register(i,value));
    addresses.forEach((address,i)=>video.write(address,(index*17+i*31)&255));
    assert.deepEqual(addresses.map(address=>video.read(address)),reference[index].read,`VDP reads in scene ${index}`);
    let hash=2166136261;
    for(const color of video.pixels())hash=Math.imul(hash^reference[index].palette[color],16777619)>>>0;
    assert.equal(reference[index].mode,'G2');
    assert.equal(hash,reference[index].hash,`SCREEN 2 pixels in scene ${index}, R2/R3/R4=${scene.regs.slice(2,5)}`);
  }
  console.log('WebMSX SCREEN 2: 64 frames and 320 wrapped VDP port reads match; rendering forced without CPU timing');
} finally {
  if(browser) await browser.close();
  await new Promise(r=>server.close(r));
}
