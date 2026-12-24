import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');

const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => {
  if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); }
  else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: process.env.MSX_BASIC_CHROME_PATH, headless: true, args:['--mute-audio'] });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const rows = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for(const [start,end] of [[0x5284,0x5360]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    // Exponent and formatting boundaries, leading/trailing zeros and signs.
    // Synthetic LIST only: no original program or music is executed.
    const samples=[
      [0x91,0x20,0x1f,0x3a,0x10,0,0,0,0,0,0],
      [0x91,0x20,0x1f,0x3b,0x10,0,0,0,0,0,0],
      [0x91,0x20,0x1f,0x3f,0x10,0,0,0,0,0,0],
      [0x91,0x20,0x1f,0x43,0x10,0,0,0,0,0,0],
      [0x91,0x20,0x1f,0x46,0x10,0,0,0,0,0,0],
      [0x91,0x20,0x1f,0x47,0x10,0,0,0,0,0,0],
      [0x91,0x20,0x1f,0x48,0x10,0,0,0,0,0,0],
      [0x91,0x20,0x1f,0xc1,0x12,0x34,0x56,0x78,0x90,0x12,0x34]
    ];
    for (const input of samples) {
      const state=0, flags=0;
      const stack=0xf000;bus.write(stack,0);bus.write(stack+1,0xe0);bus.write(stack+2,0xfa);bus.write(stack+3,0xff);bus.write(0xe000,0);bus.write(0xe001,0);bus.write(0xfee9,0xc9);bus.write(0xf664,state);bus.write(0xff8e,0xc9);bus.write(0xff48,0xc9);for(let i=0;i<input.length;i++)bus.write(0xe100+i,input[i]);bus.write(0xe100+input.length,0);
      cpu.reset();cpu.eval(`PC=0x526d; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;const emitted=[];while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x411f)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)emitted.push(cpu.eval('A'));const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}}cpu.busClockPulsesZ80(1);}
      if(cycles>=1000000)throw new Error('Routine timeout');
      results.push({payload:input.slice(3),emitted});
    }
    return results;
  }, {expected:Array.from(rom)});
  assert.equal(rows.length,8);
  console.log(JSON.stringify({reference:'MSX1 PAL ROM LIST, synthetic double boundary cases only',rows:rows.map(row=>({payload:row.payload,emitted:row.emitted,text:String.fromCharCode(...row.emitted)}))}));
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
