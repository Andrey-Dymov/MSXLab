import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { usrTableAddress } from '../../src/rom/usr-table-address.mjs';

const env = process.env;
for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) {
  if (!env[name]) throw new Error(`Missing ${name}`);
}
const rom = await readFile(env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => {
  if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); }
  else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: env.MSX_BASIC_CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const samples = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu');
    const bus = machine.eval('bus');
    for (let address = 0x5007; address <= 0x500d; address++) {
      if (bus.read(address) !== expected[address]) throw new Error('Mapped ROM differs');
    }
    const rows = [];
    for (const bc of [0,1,2,9,10,0x65,0x66,0x465,0xc65,0xc66,0x1000,0x8000,0xffff]) {
      for (const de of [0,0x1234,0xffff]) for (const flags of [0,0x55,0xaa,0xff]) {
        const stack = 0xf000, sentinel = 0xc123;
        bus.write(stack, sentinel & 255); bus.write(stack + 1, sentinel >>> 8);
        const before = Array.from({ length: 0x4000 }, (_, i) => bus.read(0xc000 + i));
        cpu.reset();
        cpu.eval(`PC=0x5007; SP=${stack}; HL=0xe100; B=${bc >>> 8}; C=${bc & 255}; DE=${de}; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
        let cycles = 0;
        while (cpu.eval('PC') !== sentinel && cycles++ < 5000) cpu.busClockPulsesZ80(1);
        if (cpu.eval('PC') !== sentinel) throw new Error('Routine timeout');
        const changes = [];
        for (let i = 0; i < before.length; i++) {
          const value = bus.read(0xc000 + i);
          if (value !== before[i]) changes.push([0xc000 + i, value]);
        }
        rows.push({ bc, de, flags, a: cpu.eval('A'), f: cpu.eval('F'), bcAfter: (cpu.eval('B') << 8) | cpu.eval('C'),
          deAfter: cpu.eval('DE'), hl: cpu.eval('HL'), ix: cpu.eval('IX'), iy: cpu.eval('IY'), sp: cpu.eval('SP'), changes });
      }
    }
    return rows;
  }, { expected: Array.from(rom) });
  for (const sample of samples) {
    const actual = usrTableAddress({ bc: sample.bc, hl: 0xe100, flags: sample.flags });
    assert.deepEqual(actual, { de: sample.deAfter, hl: sample.hl, f: sample.f });
    assert.deepEqual([sample.a, sample.bcAfter, sample.ix, sample.iy, sample.sp], [0xa5, sample.bc, 0x9abc, 0xdef0, 0xf002]);
    assert.deepEqual(sample.changes, []);
  }
  console.log(`ROM $5007: ${samples.length} cases matched, registers and RAM verified`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
