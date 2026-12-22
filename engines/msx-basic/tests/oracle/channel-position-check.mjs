import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { channelPosition } from '../../src/rom/channel-position.mjs';
import { Memory } from '../../src/core/memory.mjs';

const { MSX_BASIC_ROM_PATH: romPath, MSX_BASIC_WEBMSX_PATH: enginePath,
  MSX_BASIC_PLAYWRIGHT_PATH: playwrightPath, MSX_BASIC_CHROME_PATH: chromePath } = process.env;
if (!romPath || !enginePath || !playwrightPath || !chromePath) throw new Error('Missing oracle paths');
const rom = await readFile(romPath);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
assert.deepEqual([...rom.subarray(0x6cfb, 0x6d03)], [0x2a, 0x64, 0xf8, 0x11, 0x09, 0x00, 0x19, 0xc9]);
const engine = await readFile(enginePath);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => {
  if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); }
  else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(playwrightPath));
  browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const results = await page.evaluate(() => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu');
    const bus = machine.eval('bus');
    for (const [offset, byte] of [0x2a, 0x64, 0xf8, 0x11, 0x09, 0x00, 0x19, 0xc9].entries()) {
      if (bus.read(0x6cfb + offset) !== byte) throw new Error('Different mapped ROM');
    }
    const samples = [];
    for (const trace of [0, 1, 0xff7, 0xff8, 0xfff, 0x1234, 0xfff6, 0xfff7, 0xffff]) {
      for (const flags of [0, 0x55, 0xaa, 0xff]) {
        const stack = 0xf000, sentinel = 0xc123;
        bus.write(stack, sentinel & 255); bus.write(stack + 1, sentinel >>> 8);
        bus.write(0xf864, trace & 255); bus.write(0xf865, trace >>> 8);
        const before = Array.from({ length: 0x4000 }, (_, i) => bus.read(0xc000 + i));
        cpu.reset();
        cpu.eval(`PC=0x6cfb; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
        let cycles = 0;
        while (cpu.eval('PC') !== sentinel && cycles++ < 5000) cpu.busClockPulsesZ80(1);
        if (cpu.eval('PC') !== sentinel) throw new Error('Routine timeout');
        const changes = [];
        for (let i = 0; i < before.length; i++) {
          const value = bus.read(0xc000 + i);
          if (value !== before[i]) changes.push({ address: 0xc000 + i, value });
        }
        samples.push({ trace, flags, a: cpu.eval('A'), f: cpu.eval('F'), sp: cpu.eval('SP'),
          b: cpu.eval('B'), c: cpu.eval('C'), de: cpu.eval('DE'), hl: cpu.eval('HL'), ix: cpu.eval('IX'), iy: cpu.eval('IY'), changes });
      }
    }
    return samples;
  });
  for (const result of results) {
    const memory = new Memory();
    memory.write(0xf864, result.trace & 255); memory.write(0xf865, result.trace >>> 8);
    assert.deepEqual(channelPosition(memory, result.flags), { hl: result.hl, de: result.de, f: result.f });
    assert.equal(result.a, 0xa5);
    assert.equal(result.sp, 0xf002);
    assert.deepEqual([result.b, result.c, result.ix, result.iy], [0x12, 0x34, 0x9abc, 0xdef0]);
    assert.deepEqual(result.changes, []);
  }
  console.log(`ROM $6cfb: ${results.length} inputs matched, registers and RAM verified`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
