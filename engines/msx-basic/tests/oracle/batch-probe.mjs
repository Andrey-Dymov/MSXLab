import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

/** Probe RAM/CPU-only routines in one WebMSX session. Device-mutating routines
 * require a dedicated machine. High RAM changes are restored between cases. */
export async function probeBatch(procedures) {
  if (!Array.isArray(procedures) || !procedures.length) throw new TypeError('Expected nonempty procedures');
  for (const { address, values, initialFlags = [0] } of procedures) {
    if (!Number.isInteger(address) || address < 0 || address + 32 > 0x8000 || !Array.isArray(values) || !Array.isArray(initialFlags)) throw new TypeError('Invalid probe');
    if (values.some(value => !Number.isInteger(value) || value < 0 || value > 0xffff) || initialFlags.some(value => !Number.isInteger(value) || value < 0 || value > 255)) throw new RangeError('Invalid input value');
  }
  const { MSX_BASIC_ROM_PATH: romPath, MSX_BASIC_WEBMSX_PATH: enginePath,
    MSX_BASIC_PLAYWRIGHT_PATH: playwrightPath, MSX_BASIC_CHROME_PATH: chromePath } = process.env;
  if (!romPath || !enginePath || !playwrightPath || !chromePath) throw new Error('Set MSX_BASIC_ROM_PATH, MSX_BASIC_WEBMSX_PATH, MSX_BASIC_PLAYWRIGHT_PATH, MSX_BASIC_CHROME_PATH');
  const expectedRom = await readFile(romPath);
  if (expectedRom.length !== 32768 || createHash('sha1').update(expectedRom).digest('hex') !== 'e998f0c441f4f1800ef44e42cd1659150206cf79') throw new Error('Unexpected MSX1 PAL BIOS');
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
    return await page.evaluate(({ procedures, expected }) => {
      const machine = WMSX.room.machine;
      machine.userPause(true, false);
      const cpu = machine.eval('cpu');
      const bus = machine.eval('bus');
      for (const { address } of procedures) {
        for (let i = address; i < address + 32; i++) {
          if (bus.read(i) !== expected[i]) throw new Error(`WebMSX mapped ROM differs at $${i.toString(16)}`);
        }
      }
      const originalRam = new Uint8Array(0x4000);
      for (let i = 0; i < originalRam.length; i++) originalRam[i] = bus.read(0xc000 + i);
      const sentinel = 0xc123, stack = 0xf000;
      let dirty = [];
      const results = [];
      for (const { address, values, inputRegisters = false, lowByteInput = false, initialFlags = [0], maxCycles = 5000 } of procedures) {
        const cases = [];
        for (const value of values) for (const flags of initialFlags) {
          for (const index of dirty) bus.write(0xc000 + index, originalRam[index]);
          bus.write(stack, sentinel & 255); bus.write(stack + 1, sentinel >>> 8);
          cpu.reset();
          bus.write(0xe100, value & 0xff);
          const ramBefore = new Uint8Array(0x4000);
          for (let i = 0; i < ramBefore.length; i++) ramBefore[i] = bus.read(0xc000 + i);
          const hl = lowByteInput ? 0x3500 | (value >>> 8) : inputRegisters ? (value & 0xff00) | 0x10 : 0xe100;
          const de = lowByteInput ? 0xa600 | (value & 0xff) : inputRegisters ? ((value & 0xff) << 8) | 0x78 : 0x5678;
          cpu.eval(`PC=${address}; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=${de}; IX=0x9abc; IY=0xdef0; A=${value & 0xff}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
          let cycles = 0;
          while (cpu.eval('PC') !== sentinel && cycles++ < maxCycles) cpu.busClockPulsesZ80(1);
          if (cpu.eval('PC') !== sentinel) throw new Error(`Routine timed out at $${cpu.eval('PC').toString(16)} for ${value}`);
          const ramChanges = [];
          dirty = [];
          for (let i = 0; i < ramBefore.length; i++) {
            const after = bus.read(0xc000 + i);
            if (after !== ramBefore[i]) ramChanges.push({ address: 0xc000 + i, before: ramBefore[i], after });
            if (after !== originalRam[i]) dirty.push(i);
          }
          if (dirty.includes(0x3fff)) throw new Error('Slot register changed; use a dedicated machine');
          cases.push({ input: value, initialFlags: flags, a: cpu.eval('A'), f: cpu.eval('F'),
            b: cpu.eval('B'), c: cpu.eval('C'), de: cpu.eval('DE'), hl: cpu.eval('HL'),
            ix: cpu.eval('IX'), iy: cpu.eval('IY'), sp: cpu.eval('SP'), ramChanges, cycles });
        }
        results.push({ address, cases });
      }
      return results;
    }, { procedures, expected: Array.from(expectedRom) });
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
