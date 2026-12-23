import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const root=new URL('../../',import.meta.url);
const server=createServer(async(req,res)=>{try { if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');return res.end(engine);} if(/^\/(src|tests\/fixtures)\/[\w/.-]+\.mjs$/.test(req.url)&&!req.url.includes('..')) {res.setHeader('content-type','text/javascript');return res.end(await readFile(new URL('.'+req.url,root)));} res.end(html);}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const result=await page.evaluate(async({rom})=>{
  const [{createWebMsxDevicePorts},{createSyntheticBasicEnvironment},{dispatchBiosScreenMode},{beginBiosInit32,continueBiosInit32ColorToEi},{enterBiosVdpInterruptBoundary},{resumeBiosScreenRegisterWrite},{beginBiosScreenColorFill,enterBiosScreenColorFillBoundary,stepBiosScreenColorFill},{beginBiosScreenNameClear},{initializeBiosScreenCursor},{stepBiosFunctionKeyEntry},{enterBiosScreenFontHook}]=await Promise.all([import('/src/core/webmsx-device-ports.mjs'),import('/tests/fixtures/synthetic-basic-environment.mjs'),...['bios-screen-dispatch','bios-init32-start','bios-vdp-ei','bios-screen-shadow','bios-screen-color-fill','bios-screen-name-clear','bios-screen-cursor-home','bios-function-key-entry','bios-screen-font-entry'].map(x=>import(`/src/core/${x}.mjs`))]);
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),pcBefore=cpu.eval('PC'),ports=createWebMsxDevicePorts(machine);let biosState,finalScreen;const stop={};
  const fixture=createSyntheticBasicEnvironment(Uint8Array.from(rom),{stubScreen:true,onScreen(input,memory){
   biosState={...input};let s=dispatchBiosScreenMode(memory,input);if(s.pc!==0x0538)throw Error(`Expected SCREEN 1 initializer, got ${s.pc.toString(16)}`);s=beginBiosInit32(memory,s,ports);s=continueBiosInit32ColorToEi(memory,s,ports);s=enterBiosVdpInterruptBoundary(memory,s);s=resumeBiosScreenRegisterWrite(memory,s);s=beginBiosScreenColorFill(memory,s,ports);s=enterBiosScreenColorFillBoundary(memory,s);for(let n=0;n<32;n++)s=stepBiosScreenColorFill(memory,s,ports);
   s=beginBiosScreenNameClear(memory,s,ports);s=enterBiosScreenColorFillBoundary(memory,s);for(let n=0;n<768;n++)s=stepBiosScreenColorFill(memory,s,ports);s=initializeBiosScreenCursor(memory,s);s=stepBiosFunctionKeyEntry(memory,s);s=enterBiosScreenFontHook(memory,s);finalScreen=s.pc;throw stop;
  }});
  fixture.memory.write(0xf3bd,0x00);fixture.memory.write(0xf3be,0x18);fixture.memory.write(0xf3bf,0x00);fixture.memory.write(0xf3c0,0x20);fixture.memory.write(0xf3e9,15);fixture.memory.write(0xf3ea,4);fixture.memory.write(0xf3eb,4);
  fixture.input('10 SCREEN 1');fixture.input('20 END');try{fixture.run();throw Error('SCREEN boundary was not reached');}catch(e){if(e!==stop)throw e;}const memory=fixture.memory;

  const colorAddress=(memory.read(0xf3bf)|(memory.read(0xf3c0)<<8))&0x3fff,color=memory.read(0xf3eb);const colorByte=((memory.read(0xf3e9)<<4)|memory.read(0xf3ea))&255;const colorBytes=Array.from(machine.vdp.eval(`vram.slice(${colorAddress},${colorAddress+32})`));

  const nameAddress=(memory.read(0xf922)|(memory.read(0xf923)<<8))&0x3fff,nameBytes=Array.from(machine.vdp.eval(`vram.slice(${nameAddress},${nameAddress+768})`));
  return {pcBefore,pcAfter:cpu.eval('PC'),mode:memory.read(0xfcaf),vdp7:machine.vdp.eval('register[7]'),color,colorByte,colorBytes,nameBytes,end:finalScreen,cursor:[memory.read(0xf3dc),memory.read(0xf3dd)],lineTable:Array.from(memory.buffer(0xfbb2,24))};
 },{rom:Array.from(rom)});
 assert.equal(result.pcAfter,result.pcBefore,'WebMSX Z80 must remain paused');assert.equal(result.mode,1);assert.equal(result.vdp7,result.color);assert.equal(result.colorBytes.length,32);assert.ok(result.colorBytes.every(v=>v===result.colorByte),'color table');assert.equal(result.nameBytes.length,768);assert.ok(result.nameBytes.every(v=>v===0x20),'name table');assert.equal(result.end,0xfdc7);assert.deepEqual(result.cursor,[1,1]);assert.deepEqual(result.lineTable,Array.from({length:24},(_,i)=>24-i));
 console.log('JS BASIC source SCREEN 1 → JS INIT32 → existing WebMSX VDP: color register, 32 color bytes and 768 name bytes verified; synthetic RAM/BIOS stubs; Z80 paused; stops before mutable H.INIP hook at $FDC7; IRQ/rendering external, CNSDFG=0');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
