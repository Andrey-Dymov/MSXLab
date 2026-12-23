import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { PsgToneClock } from '../../src/core/psg-tone-clock.mjs';
for(const name of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const steps=[[0,4],[1,4],[2,8],[3,12],[4,12],[7,20],[0,5],[1,5],[4095,30],[2,8],[17,36],[6,20],[1,5],[0,5]];
 const rows=await page.evaluate(steps=>{const machine=WMSX.room.machine;machine.userPause(true,false);const audio=machine.psg.getAudioChannel();audio.reset();let init=audio.saveState();init.pa=0;init.pac=0;init.ca=0;audio.loadState(init);audio.setMixerControl(0xfe);audio.setAmplitudeA(15);const rows=[];
  for(const [period,count] of steps){audio.setPeriodA(period);const s=audio.saveState();rows.push({kind:'set',period,state:{period:s.pa,counter:s.pac,level:s.ca}});for(let n=0;n<count;n++){const sample=audio.nextSample(),t=audio.saveState();rows.push({kind:'tick',period,state:{period:t.pa,counter:t.pac,level:t.ca},sample,amplitude:t.aa});}}
  return rows;
 },steps);
 const tone=new PsgToneClock();for(const row of rows){if(row.kind==='set')tone.setPeriod(row.period);else{const level=tone.nextSample();assert.equal(row.sample,level*row.amplitude,`sample at period ${row.period}`);}assert.deepEqual(tone.state,row.state,`state after ${row.kind}, period ${row.period}`);}
 assert.throws(()=>tone.setPeriod(4096),RangeError);
 console.log(`PSG single tone clock: ${rows.length} transitions matched WebMSX phase and isolated-channel sample; no noise, envelopes, mixer integration, browser audio or real-hardware timing`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
