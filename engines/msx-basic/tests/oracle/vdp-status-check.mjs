import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { VdpVram } from '../../src/core/vdp-vram.mjs';
for (const n of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[n]) throw Error(`Missing ${n}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=[];for(const vertical of [false,true])for(const collision of [false,true])for(const invalid of [-1,0,9,31])for(const max of [0,7,31])for(const halfWritten of [false,true])cases.push({vertical,collision,invalid,max,halfWritten});
 const expected=await page.evaluate(cases=>{const m=WMSX.room.machine;m.userPause(true,false);const v=m.vdp;return cases.map(c=>{v.eval(`F=${c.vertical}; spritesCollided=${c.collision}; spritesInvalid=${c.invalid}; spritesMaxComputed=${c.max}; dataFirstWrite=${c.halfWritten?42:'null'}; register[15]=0;`);const first=v.input99(),second=v.input99();return {first,second,latch:v.eval('dataFirstWrite')};});},cases);
 for(let i=0;i<cases.length;i++){const c=cases[i],v=new VdpVram();if(c.vertical)v.signalVerticalInterrupt();if(c.collision)v.signalSpriteCollision();v.setSpriteScanResult(c.max,c.invalid);if(c.halfWritten)v.write(0x99,42);assert.equal(v.read(0x99),expected[i].first,JSON.stringify(c));assert.equal(v.read(0x99),expected[i].second,JSON.stringify(c));assert.equal(v.state.first,expected[i].latch,JSON.stringify(c));}
 const v=new VdpVram();v.writeRegister(1,0x20);v.signalVerticalInterrupt();assert.equal(v.irqPending,true);v.read(0x99);assert.equal(v.irqPending,false);
 console.log(`MSX1 VDP status port 99: ${cases.length} status/latch cases matched WebMSX; interrupt timing and sprite rendering remain external`);
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
