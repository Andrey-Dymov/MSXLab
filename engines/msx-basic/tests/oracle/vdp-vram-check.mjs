import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { VdpVram } from '../../src/core/vdp-vram.mjs';
for(const name of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const actions=[['w',0x99,0xfe],['w',0x99,0x7f],['w',0x98,0x11],['w',0x98,0x22],['w',0x98,0x33],['w',0x99,0xfe],['w',0x99,0x3f],['r',0x98],['r',0x98],['r',0x98],['r',0x98],['w',0x99,0x55],['w',0x99,0x87],['w',0x99,0xaa],['r',0x98],['w',0x99,0x42],['w',0x98,0x99],['w',0x99,0x10],['w',0x99,0xc0],['w',0x99,0],['w',0x99,0],['r',0x98]];
 let seed=123456;for(let i=0;i<200;i++){seed=(Math.imul(seed,1664525)+1013904223)>>>0;const k=seed%5,value=(seed>>>8)&255;actions.push(k===0?['r',0x98]:['w',k<=2?0x99:0x98,value]);}
 const rows=await page.evaluate(actions=>{const machine=WMSX.room.machine;machine.userPause(true,false);const v=machine.vdp;if(!v.eval('isV9918'))throw Error('Oracle is not TMS9918');v.eval('vram.fill(0); register.fill(0); vramPointer=0; dataFirstWrite=null; dataPreRead=0;');return actions.map(([op,port,value])=>{let result;if(op==='r')result=v.input98();else if(port===0x98)v.output98(value);else v.output99(value);return {result,state:{pointer:v.eval('vramPointer'),first:v.eval('dataFirstWrite'),preRead:v.eval('dataPreRead'),registers:v.eval('register.slice(0,8)')},vram:v.eval('vram.slice(0,0x4000)')};});},actions);
 const vdp=new VdpVram();for(let i=0;i<actions.length;i++){const [op,port,value]=actions[i],row=rows[i];if(op==='r')assert.equal(vdp.read(port),row.result,`read action ${i}`);else vdp.write(port,value);assert.deepEqual(vdp.state,row.state,`state action ${i}`);assert.deepEqual(Array.from(vdp.vram),Array.from(row.vram),`VRAM action ${i}`);}
 assert.throws(()=>vdp.read(0x99),/status is not modeled/);assert.throws(()=>vdp.readVram(0x4000),RangeError);
 console.log(`MSX1 VDP VRAM/control: ${rows.length} port actions matched WebMSX, including pre-read, latch and $3FFF wrap; no display, interrupts or physical timing`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
