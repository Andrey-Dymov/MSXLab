import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { PsgNoiseClock } from '../../src/core/psg-noise-clock.mjs';
for(const name of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const steps=[[0,true,24],[1,true,40],[2,true,40],[3,true,40],[7,false,10],[7,true,100],[31,true,100],[2,true,20],[0,false,10],[0,true,32]];
 const rows=await page.evaluate(steps=>{const machine=WMSX.room.machine;machine.userPause(true,false);const audio=machine.psg.getAudioChannel();audio.reset();let init=audio.saveState();init.pn=1;init.pnc=1;init.cn=0;init.lf=0x1fffe;audio.loadState(init);audio.setAmplitudeA(15);const state=()=>{const t=audio.saveState();return {period:t.pn,counter:t.pnc,level:t.cn,lfsr:t.lf};};const rows=[];
  for(const [period,enabled,count] of steps){audio.setPeriodN(period);audio.setMixerControl(enabled?0xf7:0xff);rows.push({kind:'set',period,state:state()});for(let n=0;n<count;n++){const sample=audio.nextSample(),t=audio.saveState();rows.push({kind:'tick',period,enabled,state:state(),sample,amplitude:t.aa});}}
  return rows;
 },steps);
 const noise=new PsgNoiseClock();for(const row of rows){if(row.kind==='set')noise.setPeriod(row.period);else{const level=noise.nextSample(row.enabled);assert.equal(row.sample,(row.enabled?level:1)*row.amplitude,`sample at period ${row.period}`);}assert.deepEqual(noise.state,row.state,`state after ${row.kind}, period ${row.period}`);}
 assert.throws(()=>noise.setPeriod(32),RangeError);assert.throws(()=>noise.nextSample(),TypeError);
 console.log(`PSG noise clock: ${rows.length} transitions matched WebMSX LFSR phase and isolated-channel sample; no browser audio, envelopes or real-hardware timing`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
