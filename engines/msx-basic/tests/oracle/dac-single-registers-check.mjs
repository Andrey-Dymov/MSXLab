import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { readDacToRegisters, writeDacFromRegisters } from '../../src/rom/dac-single-registers.mjs';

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
  const results = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu');
    const bus = machine.eval('bus');
    const rows = [];
    for (const address of [0x2ec1, 0x2ecc]) {
      for (let i = address; i < address + 11; i++) {
        if (bus.read(i) !== expected[i]) throw new Error(`Mapped ROM differs at ${i.toString(16)}`);
      }
      for (let n = 0; n < 128; n++) for (const f of [0, 0x55, 0xaa, 0xff]) {
        const stack = 0xf000, sentinel = 0xc123;
        const bc = (n * 541 + 0x1234) & 0xffff, de = (n * 997 + 0x5678) & 0xffff;
        const hl = (n * 37 + 0xe100) & 0xffff;
        bus.write(stack, sentinel & 255); bus.write(stack + 1, sentinel >>> 8);
        const dac = [n, (n * 13) & 255, (n * 31) & 255, (n * 73) & 255];
        dac.forEach((v, i) => bus.write(0xf7f6 + i, v));
        const before = Array.from({ length: 0x4000 }, (_, i) => bus.read(0xc000 + i));
        cpu.reset();
        cpu.eval(`PC=${address}; SP=${stack}; HL=${hl}; B=${bc >>> 8}; C=${bc & 255}; DE=${de}; IX=0x9abc; IY=0xdef0; A=0xa5; F=${f}; IFF1=0; ackINT=false; T=-1;`);
        let cycles = 0;
        while (cpu.eval('PC') !== sentinel && cycles++ < 5000) cpu.busClockPulsesZ80(1);
        if (cpu.eval('PC') !== sentinel) throw new Error('Routine timeout');
        const changes = [];
        for (let i = 0; i < before.length; i++) {
          const after = bus.read(0xc000 + i);
          if (before[i] !== after) changes.push([0xc000 + i, after]);
        }
        rows.push({ address, bc, de, hl, f, dac, out: { a: cpu.eval('A'), f: cpu.eval('F'),
          bc: (cpu.eval('B') << 8) | cpu.eval('C'), de: cpu.eval('DE'), hl: cpu.eval('HL'), ix: cpu.eval('IX'),
          iy: cpu.eval('IY'), sp: cpu.eval('SP') }, changes });
      }
    }
    return rows;
  }, { expected: Array.from(rom) });
  for (const row of results) {
    const memory = new Memory();
    memory.buffer(0xf7f6, 4).set(row.dac);
    const actual = row.address === 0x2ec1
      ? writeDacFromRegisters(memory, row)
      : readDacToRegisters(memory, row);
    assert.deepEqual(actual, { bc: row.out.bc, de: row.out.de, hl: row.out.hl, f: row.out.f });
    assert.deepEqual([row.out.a, row.out.ix, row.out.iy, row.out.sp], [0xa5, 0x9abc, 0xdef0, 0xf002]);
    const expectedChanges = [];
    for (let i = 0; i < 4; i++) if (row.dac[i] !== memory.read(0xf7f6 + i)) expectedChanges.push([0xf7f6 + i, memory.read(0xf7f6 + i)]);
    assert.deepEqual(row.changes, expectedChanges);
  }
  console.log(`ROM $2EC1/$2ECC: ${results.length} cases matched, registers, stack and 16 KiB RAM verified`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
