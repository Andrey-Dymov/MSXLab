import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';

// Runs an isolated WebMSX machine and exercises PAL ROM code through its Z80.
export async function probeRoutine({ address, values, memoryInput = false, inputRegisters = false, initialFlags = [0], maxCycles = 5000, memoryInputXor = 0, completeInstruction = false }) {
  const romPath = process.env.MSX_BASIC_ROM_PATH;
  const enginePath = process.env.MSX_BASIC_WEBMSX_PATH;
  const playwrightPath = process.env.MSX_BASIC_PLAYWRIGHT_PATH;
  const chromePath = process.env.MSX_BASIC_CHROME_PATH;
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
    return await page.evaluate(({ address, values, memoryInput, inputRegisters, initialFlags, maxCycles, memoryInputXor, completeInstruction, expected }) => {
      const machine = WMSX.room.machine;
      machine.userPause(true, false);
      const cpu = machine.eval('cpu');
      const bus = machine.eval('bus');
      for (let i = address; i < address + 32; i++) {
        if (bus.read(i) !== expected[i]) throw new Error(`WebMSX mapped ROM differs at $${i.toString(16)}`);
      }
      const sentinel = 0xc123, stack = 0xf000;
      return values.flatMap(value => initialFlags.map(flags => {
        bus.write(stack, sentinel & 255); bus.write(stack + 1, sentinel >>> 8);
        cpu.reset();
        bus.write(0xe100, (value ^ memoryInputXor) & 0xff);
        const ramBefore = new Uint8Array(0x4000);
        for (let i = 0; i < ramBefore.length; i++) ramBefore[i] = bus.read(0xc000 + i);
        const hl = inputRegisters ? (value & 0xff00) | 0x10 : 0xe100;
        const de = inputRegisters ? ((value & 0xff) << 8) | 0x78 : 0x5678;
        cpu.eval(`PC=${address}; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=${de}; IX=0x9abc; IY=0xdef0; A=${value & 0xff}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
        let count = 0;
        while ((cpu.eval('PC') !== sentinel || (completeInstruction && cpu.eval('T') > 0)) && count++ < maxCycles) cpu.busClockPulsesZ80(1);
        if (cpu.eval('PC') !== sentinel || (completeInstruction && cpu.eval('T') > 0)) throw new Error(`Routine timed out at $${cpu.eval('PC').toString(16)} for ${value}`);
        const ramChanges = [];
        for (let i = 0; i < ramBefore.length; i++) {
          const after = bus.read(0xc000 + i);
          if (after !== ramBefore[i]) ramChanges.push({ address: 0xc000 + i, before: ramBefore[i], after });
        }
        return { input: value, initialFlags: flags, a: cpu.eval('A'), f: cpu.eval('F'),
          b: cpu.eval('B'), c: cpu.eval('C'), de: cpu.eval('DE'), hl: cpu.eval('HL'),
          ix: cpu.eval('IX'), iy: cpu.eval('IY'), sp: cpu.eval('SP'), ramChanges, cycles: count };
      }));
    }, { address, values, memoryInput, inputRegisters, initialFlags, maxCycles, memoryInputXor, completeInstruction, expected: Array.from(expectedRom) });
  } finally {
    if (browser) await browser.close();
    await new Promise(resolve => server.close(resolve));
  }
}
