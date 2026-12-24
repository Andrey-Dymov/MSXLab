// Original PAL MSX1 BIOS BEEP: PSG writes and Z80 bus-cycle durations.
// Requires only locally supplied assets; runs in an isolated headless WebMSX.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createMsxMusic} from '../../src/experiments/application-basic/port6502/msx-music.mjs';

for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  await page.waitForFunction(()=>{const v=WMSX.room.machine.vdp;return String.fromCharCode(...v.eval('vram.slice(layoutTableAddress,layoutTableAddress+960)')).includes('Enter date');},{timeout:30000});
  await page.evaluate(()=>WMSX.room.machine.eval('bios').getKeyboardExtension().typeString('\r'));
  await page.waitForTimeout(3000);
  await page.evaluate(expected=>{
    const machine=WMSX.room.machine,bus=machine.eval('bus'),cpu=machine.eval('cpu'),psg=machine.psg;
    for(let i=0x4173;i<=0x41b3;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');
    window.__beepTrace=[];let selected=0;
    bus.connectOutputDevice(0xa0,value=>{selected=value;psg.outputA0(value);});
    bus.connectOutputDevice(0xa1,value=>{window.__beepTrace.push({cycle:cpu.getBUSCycles(),reg:selected,value,marker:bus.read(0xc000)});psg.outputA1(value);});
    machine.eval('bios').getKeyboardExtension().typeString('10 POKE &HC000,17:BEEP:BEEP:BEEP:BEEP:BEEP:POKE &HC000,18:END\rRUN\r');
  },Array.from(rom));
  await page.waitForFunction(()=>WMSX.room.machine.eval('bus').read(0xc000)===18,{timeout:30000});
  const trace=await page.evaluate(()=>window.__beepTrace.filter(event=>event.marker===17));
  const ons=trace.filter(event=>event.reg===8&&event.value===7);
  const offs=trace.filter(event=>event.reg===8&&event.value===0);
  assert.equal(ons.length,5);assert.equal(offs.length,5);
  const duration=ons.map((on,i)=>(offs[i].cycle-on.cycle)/3579545);
  assert.ok(duration.every(seconds=>seconds>0.042&&seconds<0.048),JSON.stringify(duration));
  const toneLow=trace.filter(event=>event.reg===0),toneHigh=trace.filter(event=>event.reg===1);
  assert.equal(toneLow.length,5);assert.ok(toneLow.every(event=>event.value===85));
  assert.equal(toneHigh.length,5);assert.ok(toneHigh.every(event=>event.value===0));
  const beep=createMsxMusic().beep();
  const webMsxClock=await page.evaluate(()=>wmsx.Machine.BASE_CPU_CLOCK);
  assert.equal(webMsxClock,3584160);
  assert.equal(beep.volume,7);assert.equal(beep.frequency,webMsxClock/32/85);
  assert.ok(duration.every(seconds=>Math.abs(seconds-beep.duration)<0.004));
  console.log(`ROM BEEP: five PSG period-85/volume-7 tones, ${(duration.map(s=>(s*1000).toFixed(2))).join(', ')} ms; each ends before the next BASIC statement`);
} finally {
  if(browser)await browser.close();await new Promise(r=>server.close(r));
}
