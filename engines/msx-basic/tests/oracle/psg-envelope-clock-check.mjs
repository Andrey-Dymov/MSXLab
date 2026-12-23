import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { PsgEnvelopeClock } from '../../src/core/psg-envelope-clock.mjs';
for(const name of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const steps=[];for(let shape=0;shape<16;shape++)for(const period of [0,1,2,7])steps.push([shape,period,period===7?130:75]);
 const rows=await page.evaluate(steps=>{const machine=WMSX.room.machine;machine.userPause(true,false);const audio=machine.psg.getAudioChannel();audio.reset();let init=audio.saveState();init.pe=1;init.pec=1;init.ce=0;init.de=0;init.cne=init.ate=init.ale=init.he=false;audio.loadState(init);audio.setMixerControl(0xff);audio.setAmplitudeA(16);const state=()=>{const t=audio.saveState();return {period:t.pe,counter:t.pec,level:t.ce,direction:t.de,continue:t.cne,attack:t.ate,alternate:t.ale,hold:t.he};};const rows=[];
  for(const [shape,period,count] of steps){audio.setPeriodE(period);audio.setEnvelopeControl(shape);rows.push({kind:'set',shape,period,state:state()});for(let n=0;n<count;n++){const sample=audio.nextSample(),t=audio.saveState();rows.push({kind:'tick',shape,period,state:state(),sample,amplitude:t.aa});}}
  return rows;
 },steps);
 const envelope=new PsgEnvelopeClock();for(const row of rows){if(row.kind==='set'){envelope.setPeriod(row.period);envelope.setShape(row.shape);}else{const level=envelope.nextSample(),expected=level===0?0:Math.pow(2,-(15-level)/2)*0.28;assert.ok(Math.abs(row.sample-expected)<1e-14,`isolated sample shape ${row.shape}`);}assert.deepEqual(envelope.state,row.state,`state after ${row.kind}, shape ${row.shape}, period ${row.period}`);}
 assert.throws(()=>envelope.setPeriod(65536),RangeError);assert.throws(()=>envelope.setShape(16),RangeError);
 console.log(`PSG envelope clock: ${rows.length} transitions across 16 shapes and 4 periods matched WebMSX phase and isolated-channel sample; no browser audio or physical timing`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
