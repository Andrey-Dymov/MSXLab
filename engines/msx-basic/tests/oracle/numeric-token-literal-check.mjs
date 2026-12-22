import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { saveNumericTokenLiteral } from '../../src/rom/numeric-token-literal.mjs';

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
    for (let i = 0x469a; i <= 0x46ad; i++) if (bus.read(i) !== expected[i]) throw new Error(`ROM differs at ${i.toString(16)}`);
    return [0x469a, 0x469f].map(address => {
      const rows = [];
      for (let a = 0; a < 256; a++) for (const flags of [0, 0x55, 0xaa, 0xff]) {
        const stack = 0xf000, sentinel = 0xc123, hl = 0xe000 | (a ^ flags), token = a ^ 0x96;
        bus.write(stack, flags); bus.write(stack + 1, token);
        bus.write(stack + 2, sentinel & 255); bus.write(stack + 3, sentinel >>> 8);
        for (let i = 0xf666; i <= 0xf66b; i++) bus.write(i, 0x55);
        cpu.reset();
        cpu.eval(`PC=${address}; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${a}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
        let cycles = 0;
        while (cpu.eval('PC') !== sentinel && cycles++ < 5000) cpu.busClockPulsesZ80(1);
        if (cpu.eval('PC') !== sentinel) throw new Error('Routine timeout');
        rows.push({ input: a, flags, hl, token, a: cpu.eval('A'), f: cpu.eval('F'), outHl: cpu.eval('HL'),
          b: cpu.eval('B'), c: cpu.eval('C'), de: cpu.eval('DE'), ix: cpu.eval('IX'), iy: cpu.eval('IY'), sp: cpu.eval('SP'),
          memory: Array.from({length: 6}, (_, i) => bus.read(0xf666 + i)) });
      }
      return {address, rows};
    });
  }, { expected: Array.from(rom) });
  for (const group of groups) {
    for (const row of group.rows) {
      const memory = new Memory();
      for (let i = 0xf666; i <= 0xf66b; i++) memory.write(i, 0x55);
      memory.write(0xf000, row.flags); memory.write(0xf001, row.token); memory.write(0xf002, 0x23); memory.write(0xf003, 0xc1);
      const result = saveNumericTokenLiteral(memory, {a: row.input, f: row.flags, hl: row.hl, sp: 0xf000}, {saveTextPointer: group.address === 0x469a});
      assert.deepEqual([result.a, result.f, result.hl, result.sp, result.pc], [row.a, row.f, row.outHl, row.sp, 0xc123]);
      assert.deepEqual(Array.from({length: 6}, (_, i) => memory.read(0xf666+i)), row.memory);
      assert.deepEqual([row.b, row.c, row.de, row.ix, row.iy], [0x12, 0x34, 0x5678, 0x9abc, 0xdef0]);
    }
    console.log(`ROM $${group.address.toString(16)}: ${group.rows.length} cases matched`);
  }
} finally {
  if (browser) await browser.close();
  await new Promise(resolve => server.close(resolve));
}
