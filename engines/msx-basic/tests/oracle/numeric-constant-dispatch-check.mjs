import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { dispatchNumericConstant } from '../../src/rom/numeric-constant-dispatch.mjs';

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
    for (let i = 0x46e8; i <= 0x4717; i++) if (bus.read(i) !== expected[i]) throw new Error(`ROM differs at ${i.toString(16)}`);
    const rows = [];
    for (let token = 0; token < 256; token++) for (const typ of [0, 2, 4, 8, 255]) {
      bus.write(0xf668, token); bus.write(0xf669, typ); bus.write(0xf66a, 0x00); bus.write(0xf66b, 0xe1);
      bus.write(0xf663, 0x55); bus.write(0xf7f8, 0x55); bus.write(0xf7f9, 0x55);
      bus.write(0xe103, 0x34); bus.write(0xe104, 0x12);
      cpu.reset();
      cpu.eval(`PC=0x46e8; SP=0xf000; HL=0x9876; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0xaa; F=0x55; IFF1=0; ackINT=false; T=-1;`);
      let cycles = 0;
      while (!([0x3236, 0x2f08].includes(cpu.eval('PC')) && cpu.eval('T') <= 0) && cycles++ < 5000) cpu.busClockPulsesZ80(1);
      if (cycles >= 5000) throw new Error('Routine timeout');
      rows.push({ token, typ, a: cpu.eval('A'), f: cpu.eval('F'), hl: cpu.eval('HL'), pc: cpu.eval('PC'),
        b: cpu.eval('B'), c: cpu.eval('C'), de: cpu.eval('DE'), ix: cpu.eval('IX'), iy: cpu.eval('IY'), sp: cpu.eval('SP'),
        mem: [bus.read(0xf663), bus.read(0xf7f8), bus.read(0xf7f9)] });
    }
    return rows;
  }, { expected: Array.from(rom) });
  for (const row of groups) {
    const memory = new Memory();
    memory.write(0xf668, row.token); memory.write(0xf669, row.typ); memory.write(0xf66a, 0); memory.write(0xf66b, 0xe1);
    memory.write(0xf663, 0x55); memory.write(0xf7f8, 0x55); memory.write(0xf7f9, 0x55); memory.write(0xe103, 0x34); memory.write(0xe104, 0x12);
    const s = dispatchNumericConstant(memory, { a: 0xaa, f: 0x55, hl: 0x9876, de: 0x5678 });
    assert.deepEqual([s.a, s.f, s.hl, s.de, s.pc], [row.a, row.f, row.hl, row.de, row.pc], `token ${row.token}, type ${row.typ}`);
    assert.deepEqual([memory.read(0xf663), memory.read(0xf7f8), memory.read(0xf7f9)], row.mem);
    assert.deepEqual([row.b, row.c, row.ix, row.iy, row.sp], [0x12, 0x34, 0x9abc, 0xdef0, 0xf000]);
  }
  console.log(`ROM $46e8: ${groups.length} cases matched at BIOS boundaries`);
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
