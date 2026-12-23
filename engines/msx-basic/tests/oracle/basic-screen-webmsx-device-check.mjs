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
 const result=await page.evaluate(async expected=>{
  const [{Memory},{createWebMsxDevicePorts},{continueBasicExpression},{dispatchBiosScreenMode},{beginBiosInit32,continueBiosInit32ColorToEi},{enterBiosVdpInterruptBoundary},{resumeBiosScreenRegisterWrite},{beginBiosScreenColorFill,enterBiosScreenColorFillBoundary,stepBiosScreenColorFill},{beginBiosScreenNameClear}]=await Promise.all(['memory','webmsx-device-ports'].map(x=>import(`/src/core/${x}.mjs`)).concat([import('/src/rom/basic-expression-flow.mjs'),...['bios-screen-dispatch','bios-init32-start','bios-vdp-ei','bios-screen-shadow','bios-screen-color-fill','bios-screen-name-clear'].map(x=>import(`/src/core/${x}.mjs`))]));
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),pcBefore=cpu.eval('PC'),memory=new Memory(),ports=createWebMsxDevicePorts(machine);for(let i=0;i<65536;i++)memory.write(i,bus.read(i));for(let i=0x4000;i<0x8000;i++)if(memory.read(i)!==expected[i])throw Error(`Unexpected BASIC ROM at ${i.toString(16)}`);
  memory.write(0xf000,0x23);memory.write(0xf001,0xc1);memory.write(0xff70,0xc9);memory.write(0xffc0,0xc9);memory.write(0xe200,0x31);memory.write(0xe201,0);
  let s=continueBasicExpression(memory,{pc:0x79cc,sp:0xf000,hl:0xe200,bc:0x2134,de:0x2356,a:0x31,f:0},{stopAt:[0x005f]});if(s.pc!==0x005f)throw Error(`Expected CHGMOD, got ${s.pc.toString(16)}`);
  s=dispatchBiosScreenMode(memory,s);if(s.pc!==0x0538)throw Error('Expected SCREEN 1 initializer');s=beginBiosInit32(memory,s,ports);s=continueBiosInit32ColorToEi(memory,s,ports);s=enterBiosVdpInterruptBoundary(memory,s);s=resumeBiosScreenRegisterWrite(memory,s);s=beginBiosScreenColorFill(memory,s,ports);s=enterBiosScreenColorFillBoundary(memory,s);for(let n=0;n<32;n++)s=stepBiosScreenColorFill(memory,s,ports);
  const colorAddress=(memory.read(0xf3bf)|(memory.read(0xf3c0)<<8))&0x3fff,color=memory.read(0xf3eb);const colorByte=((memory.read(0xf3e9)<<4)|memory.read(0xf3ea))&255;const colorBytes=Array.from(machine.vdp.eval(`vram.slice(${colorAddress},${colorAddress+32})`));
  s=beginBiosScreenNameClear(memory,s,ports);s=enterBiosScreenColorFillBoundary(memory,s);for(let n=0;n<768;n++)s=stepBiosScreenColorFill(memory,s,ports);
  const nameAddress=(memory.read(0xf922)|(memory.read(0xf923)<<8))&0x3fff,nameBytes=Array.from(machine.vdp.eval(`vram.slice(${nameAddress},${nameAddress+768})`));
  return {pcBefore,pcAfter:cpu.eval('PC'),mode:memory.read(0xfcaf),vdp7:machine.vdp.eval('register[7]'),color,colorByte,colorAddress,colorBytes,nameAddress,nameBytes,end:s.pc};
 },Array.from(rom));
 assert.equal(result.pcAfter,result.pcBefore,'Z80 PC must not change');assert.equal(result.mode,1);assert.equal(result.vdp7,result.color);assert.equal(result.colorBytes.length,32);assert.ok(result.colorBytes.every(v=>v===result.colorByte),`colors ${result.colorBytes}`);assert.equal(result.nameBytes.length,768);assert.ok(result.nameBytes.every(v=>v===0x20),'name table');assert.equal(result.end,0x0792);
 console.log('JS BASIC SCREEN 1 handler → JS INIT32 → existing WebMSX VDP: color register, 32 color bytes and 768 name bytes verified; Z80 paused; IRQ, rendering and full SCREEN completion remain external');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
