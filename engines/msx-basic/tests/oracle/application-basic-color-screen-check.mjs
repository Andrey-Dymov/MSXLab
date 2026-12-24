import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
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
  await page.evaluate(()=>WMSX.room.keyboard.typeString('\r\r10 COLOR ,:PRINT 123\rRUN\r10 COLOR ,3,:PRINT 456\rRUN\r10 COLOR -.1:PRINT 135\rRUN\r10 COLOR -1:PRINT 246\rRUN\r10 COLOR 15.9:PRINT 678\rRUN\r'));
  await page.waitForTimeout(14000);
  const screen=()=>page.evaluate(()=>{const v=WMSX.room.machine.vdp,a=v.eval('layoutTableAddress');return Array.from(v.vram.slice(a,a+960),c=>c>=32&&c<=126?String.fromCharCode(c):'.').join('');});
  const content=await screen();const lines=(content.match(/.{1,40}/g)||[]).map(line=>line.trim());
  for(const expected of ['123','Missing operand in 10','135','Illegal function call in 10','678']) assert.ok(lines.includes(expected),`ROM screen missing ${expected}`);
  assert.match(runApplicationBasic('10 COLOR ,:PRINT 123'),/123/);
  assert.match(runApplicationBasic('10 COLOR ,3,:PRINT 456'),/Missing operand in 10/);
  assert.match(runApplicationBasic('10 COLOR -.1:PRINT 135'),/135/);
  assert.match(runApplicationBasic('10 COLOR -1:PRINT 246'),/FC ERROR/);
  assert.match(runApplicationBasic('10 COLOR 15.9:PRINT 678'),/678/);
  console.log('COLOR: five real ROM screen outcomes and JS success/error conditions matched; other error texts not compared');

}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
