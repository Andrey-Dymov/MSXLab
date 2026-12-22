import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { makeTemporaryStringDescriptor } from '../../src/rom/temporary-string-descriptor.mjs';
import { Memory } from '../../src/core/memory.mjs';

const { MSX_BASIC_ROM_PATH: romPath, MSX_BASIC_WEBMSX_PATH: enginePath,
  MSX_BASIC_PLAYWRIGHT_PATH: playwrightPath, MSX_BASIC_CHROME_PATH: chromePath } = process.env;
if (!romPath || !enginePath || !playwrightPath || !chromePath) throw new Error('Missing oracle paths');
const rom = await readFile(romPath);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
assert.deepEqual([...rom.subarray(0x662a, 0x6635)], [0x21, 0x98, 0xf6, 0xe5, 0x77, 0x23, 0x73, 0x23, 0x72, 0xe1, 0xc9]);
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
    for (const [offset, byte] of [0x21, 0x98, 0xf6, 0xe5, 0x77, 0x23, 0x73, 0x23, 0x72, 0xe1, 0xc9].entries()) {
      if (bus.read(0x662a + offset) !== byte) throw new Error('Different mapped ROM');
    }
    const samples = [];
    for (const trace of [0, 1, 0x55, 0x80, 0xff]) {
      for (const flags of [0, 0x55, 0xaa, 0xff]) {
        const stack = 0xf000, sentinel = 0xc123;
        bus.write(stack, sentinel & 255); bus.write(stack + 1, sentinel >>> 8);
        for (const address of [0xeffe, 0xefff, 0xf698, 0xf699, 0xf69a]) bus.write(address, 0);
        const before = Array.from({ length: 0x4000 }, (_, i) => bus.read(0xc000 + i));
        cpu.reset();
        cpu.eval(`PC=0x662a; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${trace}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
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
    memory.write(0xf000, 0x23);
    memory.write(0xf001, 0xc1);
    const actual = makeTemporaryStringDescriptor(memory, { a: result.trace, de: 0x5678, sp: 0xf000, f: result.flags });
    assert.deepEqual(actual, { a: result.a, de: result.de, hl: result.hl, sp: result.sp, pc: 0xc123, f: result.f });
    assert.deepEqual([result.b, result.c, result.ix, result.iy], [0x12, 0x34, 0x9abc, 0xdef0]);
    const changes = [0xeffe, 0xefff, 0xf698, 0xf699, 0xf69a].filter(address => memory.read(address)).map(address => ({ address, value: memory.read(address) }));
    assert.deepEqual(result.changes, changes);
  }
  console.log(`ROM $662a: ${results.length} inputs matched, registers and RAM verified`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
