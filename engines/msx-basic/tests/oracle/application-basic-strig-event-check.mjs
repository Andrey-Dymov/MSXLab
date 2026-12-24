import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { runBasicProgram, BasicRuntimeBoundaryError } from '../../src/rom/basic-program-runtime.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  await page.waitForTimeout(3000);
  await page.evaluate(()=>WMSX.room.keyboard.typeString('\r\r10 ON STRIG GOSUB 100:STRIG(0) ON\r20 GOTO 20\r100 PRINT CHR$(88);CHR$(89);CHR$(90):RETURN\rRUN\r'));
  const screen=()=>page.evaluate(()=>{const v=WMSX.room.machine.vdp,a=v.eval('layoutTableAddress');return Array.from(v.vram.slice(a,a+960),c=>c>=32&&c<=126?String.fromCharCode(c):'.').join('');});
  await page.waitForFunction(()=>{const v=WMSX.room.machine.vdp,a=v.eval('layoutTableAddress');const t=Array.from(v.vram.slice(a,a+960),c=>c>=32&&c<=126?String.fromCharCode(c):'.').join('');return t.includes('RUN')&&t.includes('GOTO 20');},null,{timeout:15000});
  await page.waitForTimeout(500);assert.equal(((await screen()).match(/XYZ/g)||[]).length,0);
  await page.evaluate(()=>WMSX.room.keyboard.processMSXKey('SPACE',true));
  await page.waitForFunction(()=>{const v=WMSX.room.machine.vdp,a=v.eval('layoutTableAddress');return String.fromCharCode(...v.vram.slice(a,a+960)).includes('XYZ');},null,{timeout:5000});
  await page.waitForTimeout(500);assert.equal(((await screen()).match(/XYZ/g)||[]).length,1,'held SPACE should not continually retrigger');
  await page.evaluate(()=>WMSX.room.keyboard.processMSXKey('SPACE',false));await page.waitForTimeout(200);
  await page.evaluate(()=>WMSX.room.keyboard.processMSXKey('SPACE',true));await page.waitForTimeout(400);await page.evaluate(()=>WMSX.room.keyboard.processMSXKey('SPACE',false));
  assert.equal(((await screen()).match(/XYZ/g)||[]).length,2,'a fresh press should trigger again');
  console.log('Original ROM: ON STRIG(0) executes once per SPACE press; real VDP interrupts');

}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
