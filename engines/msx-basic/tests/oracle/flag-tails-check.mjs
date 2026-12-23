import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { clearDrawFlags, orDrawFlags, writeDataFlags } from '../../src/rom/flag-tails.mjs';

const paths = ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH'];
for (const name of paths) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => {
  if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); }
  else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: process.env.MSX_BASIC_CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const groups = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu');
    const bus = machine.eval('bus');
    const cases = [
      { address: 0x5300, variable: 0xf664 },
      { address: 0x5e3d, variable: 0xfcbb },
      { address: 0x5e48, variable: 0xfcbb },
    ];
    return cases.map(({ address, variable }) => {
      for (let i = address; i < address + 16; i++) {
        if (bus.read(i) !== expected[i]) throw new Error(`ROM differs at ${i.toString(16)}`);
      }
      const rows = [];
      for (let a = 0; a < 256; a++) {
        for (const flags of [0, 0x55, 0xaa, 0xff]) {
          const stack = 0xf000, sentinel = 0xc123, prior = a ^ 0x55;
          bus.write(stack, sentinel & 255); bus.write(stack + 1, sentinel >>> 8);
          bus.write(variable, prior);
          const before = Array.from({ length: 0x4000 }, (_, i) => bus.read(0xc000 + i));
          cpu.reset();
          cpu.eval(`PC=${address}; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${a}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
          let cycles = 0;
          while (cpu.eval('PC') !== sentinel && cycles++ < 5000) cpu.busClockPulsesZ80(1);
          if (cpu.eval('PC') !== sentinel) throw new Error('Routine timeout');
          const changes = [];
          for (let i = 0; i < before.length; i++) {
            const value = bus.read(0xc000 + i);
            if (value !== before[i]) changes.push([0xc000 + i, value]);
          }
          rows.push({ input: a, prior, a: cpu.eval('A'), f: cpu.eval('F'), hl: cpu.eval('HL'),
            b: cpu.eval('B'), c: cpu.eval('C'), de: cpu.eval('DE'), ix: cpu.eval('IX'), iy: cpu.eval('IY'), sp: cpu.eval('SP'), memory: bus.read(variable), changes });
        }
      }
      return { address, variable, rows };
    });
  }, { expected: Array.from(rom) });
  for (const group of groups) {
    for (const result of group.rows) {
      const memory = new Memory();
      memory.write(group.variable, result.prior);
      const actual = group.address === 0x5300 ? writeDataFlags(memory, result.input)
        : group.address === 0x5e3d ? clearDrawFlags(memory) : orDrawFlags(memory, result.input);
      assert.equal(actual.a, result.a);
      assert.equal(actual.f, result.f);
      assert.equal(actual.hl ?? 0xe100, result.hl);
      assert.equal(memory.read(group.variable), result.memory);
      assert.deepEqual(result.changes, result.prior === result.memory ? [] : [[group.variable, result.memory]], 'unexpected RAM changes');
      assert.deepEqual([result.b, result.c, result.de, result.ix, result.iy, result.sp], [0x12, 0x34, 0x5678, 0x9abc, 0xdef0, 0xf002]);
    }
    console.log(`ROM $${group.address.toString(16)}: ${group.rows.length} input and flag cases matched`);
  }
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
