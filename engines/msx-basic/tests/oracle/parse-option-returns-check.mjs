import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { returnOptionWithCarry, returnDefaultOption } from '../../src/rom/parse-option-returns.mjs';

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
    for (const address of [0x7830, 0x7833]) {
      for (let i = 0; i < 32; i++) if (bus.read(address + i) !== expected[address + i]) throw new Error('Different mapped ROM');
      for (let low = 0; low < 256; low++) for (const flags of [0, 0x55, 0xaa, 0xff]) {
        const stack = 0xf000, sentinel = 0xc123, high = low ^ 0xff;
        bus.write(stack, low); bus.write(stack + 1, high);
        bus.write(stack + 2, sentinel & 255); bus.write(stack + 3, sentinel >>> 8);
        const before = new Uint8Array(0x4000);
        for (let i = 0; i < before.length; i++) before[i] = bus.read(0xc000 + i);
        cpu.reset();
        cpu.eval(`PC=${address}; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
        let cycles = 0;
        while (cpu.eval('PC') !== sentinel && cycles++ < 5000) cpu.busClockPulsesZ80(1);
        if (cpu.eval('PC') !== sentinel) throw new Error('Routine timeout');
        const changes = [];
        for (let i = 0; i < before.length; i++) if (bus.read(0xc000 + i) !== before[i]) changes.push(0xc000 + i);
        rows.push({address, low, high, flags, a: cpu.eval('A'), f: cpu.eval('F'), b: cpu.eval('B'), c: cpu.eval('C'), de: cpu.eval('DE'), hl: cpu.eval('HL'), ix: cpu.eval('IX'), iy: cpu.eval('IY'), sp: cpu.eval('SP'), changes});
      }
    }
    return rows;
  }, {expected: Array.from(rom)});
  for (const row of results) {
    const memory = new Memory();
    [row.low, row.high, 0x23, 0xc1].forEach((value, i) => memory.write(0xf000 + i, value));
    if (row.address === 0x7830) {
      assert.deepEqual(returnOptionWithCarry(memory, 0xf000, row.flags), {hl: row.hl, pc: 0xc123, sp: row.sp, f: row.f});
      assert.deepEqual([row.b, row.c], [0x12, 0x34]);
    } else {
      assert.deepEqual(returnDefaultOption(memory, 0xf000, row.flags), {bc: (row.b << 8) | row.c, pc: 0xc123, sp: row.sp, f: row.f});
      assert.equal(row.hl, 0xe100);
    }
    assert.deepEqual([row.a, row.de, row.ix, row.iy], [0xa5, 0x5678, 0x9abc, 0xdef0]);
    assert.deepEqual(row.changes, []);
  }
  console.log(`ROM $7830/$7833: ${results.length} stack/F cases matched registers and RAM`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
