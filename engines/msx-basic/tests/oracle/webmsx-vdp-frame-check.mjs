import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
for(const n of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[n]) throw Error(`Missing ${n}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const html='<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const src=new URL('../../src/',import.meta.url);
const server=createServer(async(req,res)=>{try { if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');return res.end(engine);} if(/^\/src\/(core|rom)\/[\w.-]+\.mjs$/.test(req.url)){res.setHeader('content-type','text/javascript');return res.end(await readFile(new URL(req.url.slice(5),src)));}res.end(html);}catch(e){res.statusCode=404;res.end(String(e));}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
 const result=await page.evaluate(async()=>{
  const [{Memory},{createWebMsxDevicePorts},{executeBiosVram},{beginBiosVdpRegisterWrite}]=await Promise.all(['memory','webmsx-device-ports','bios-vram','bios-vdp-register-write'].map(x=>import(`/src/core/${x}.mjs`)));
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),vdp=machine.vdp,pc=cpu.eval('PC'),memory=new Memory(),ports=createWebMsxDevicePorts(machine);
  memory.write(0xf000,0x34);memory.write(0xf001,0x12);
  for(const [reg,value] of [[0,0],[1,0x40],[2,6],[3,0x80],[4,0],[5,0x36],[6,0],[7,0xf1]])beginBiosVdpRegisterWrite({pc:0x057f,bc:(value<<8)|reg,a:0,f:0},ports);
  for(const [address,value] of [[0x1800,1],[0x0008,0x80],[0x0009,0],[0x2000,0xf1],[0x1b00,0xd0]])executeBiosVram(memory,{pc:0x004d,sp:0xf000,hl:address,a:value,f:0},ports);
  const info=vdp.eval("({mode:modeData.name,enabled:videoDisplayed,table:layoutTableAddress,colors:colorTableAddress,pattern:patternTableAddress,start:frameStartingActiveScanline,palette:colorPalette.slice(0,16),width:renderWidth,stride:bufferLineAdvance})");
  vdp.eval('bufferPosition=0;for(let y=0;y<192;y++){currentScanline=frameStartingActiveScanline+y;renderLineModeG1()}');
  const pixels=Array.from(vdp.eval('frameBackBuffer.slice(8,16)'));const nextRow=vdp.eval('frameBackBuffer[bufferLineAdvance+8]');
  executeBiosVram(memory,{pc:0x004d,sp:0xf000,hl:0x0008,a:0,f:0},ports);vdp.eval('bufferPosition=0;for(let y=0;y<192;y++){currentScanline=frameStartingActiveScanline+y;renderLineModeG1()}');const cleared=Array.from(vdp.eval('frameBackBuffer.slice(8,16)'));
  return {pc,after:cpu.eval('PC'),info,pixels,nextRow,cleared};
 });
 assert.equal(result.pc,result.after,'Z80 PC must stay unchanged');assert.equal(result.info.mode,'G1');assert.equal(result.info.enabled,true);assert.equal(result.pixels[0],result.info.palette[15]);assert.deepEqual(result.pixels.slice(1),Array(7).fill(result.info.palette[1]));assert.equal(result.nextRow,result.info.palette[1]);assert.deepEqual(result.cleared,Array(8).fill(result.info.palette[1]));
 console.log('JS BIOS VDP register and VRAM writes → WebMSX renders 192 active lines: foreground pixel appears and clears; Z80 paused; rendering forced directly, timing, browser display and full BASIC SCREEN are not tested');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
