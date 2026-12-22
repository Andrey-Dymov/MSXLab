import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { exchangeGraphicsX } from '../../src/rom/exchange-graphics-x.mjs';
const { MSX_BASIC_ROM_PATH: romPath, MSX_BASIC_WEBMSX_PATH: enginePath, MSX_BASIC_PLAYWRIGHT_PATH: playwrightPath, MSX_BASIC_CHROME_PATH: chromePath } = process.env;
if (!romPath || !enginePath || !playwrightPath || !chromePath) throw new Error('Missing oracle paths');
const rom = await readFile(romPath);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const bytes = [0xe5, 0xc5, 0x2a, 0xb3, 0xfc, 0xe3, 0x22, 0xb3, 0xfc, 0xc1, 0xe1, 0xc9];
assert.deepEqual([...rom.subarray(0x589b, 0x589b + bytes.length)], bytes);
const engine = await readFile(enginePath);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => { if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); } else { res.setHeader('content-type', 'text/html'); res.end(html); } });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(playwrightPath));
  browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const results = await page.evaluate(bytes => {
    const machine = WMSX.room.machine; machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (const [i, byte] of bytes.entries()) if (bus.read(0x589b + i) !== byte) throw new Error('ROM mismatch');
    const rows = [];
    for (const x of [0, 1, 0xff, 0x100, 0x8000, 0xffff]) for (const bc of [0, 1, 0x00ff, 0xff00, 0xffff]) for (const flags of [0, 0x55, 0xaa, 0xff]) {
      const hl=0x7654, sp=0xf000, sentinel=0xc123;
      bus.write(sp,sentinel&255);bus.write(sp+1,sentinel>>>8);bus.write(0xfcb3,x&255);bus.write(0xfcb4,x>>>8);
      const before=Array.from({ length: 0x4000 }, (_, i) => bus.read(0xc000 + i));
      cpu.reset(); cpu.eval(`PC=0x589b; SP=${sp}; HL=${hl}; DE=0x5678; B=${bc>>>8}; C=${bc&255}; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0; while(cpu.eval('PC') !== sentinel && cycles++ < 5000) cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC') !== sentinel) throw new Error('timeout');
      const changes=[]; for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([0xc000+i,value]);}
      rows.push({x, inputBc: bc, flags, stackBefore: [before[0x2ffc],before[0x2ffd],before[0x2ffe],before[0x2fff]], a:cpu.eval('A'), f:cpu.eval('F'), de:cpu.eval('DE'), hl:cpu.eval('HL'), sp:cpu.eval('SP'), b:cpu.eval('B'), c:cpu.eval('C'), ix:cpu.eval('IX'), iy:cpu.eval('IY'), changes});
    }
    return rows;
  }, bytes);
  for (const row of results) {
    const mem = new Memory(); mem.write(0xfcb3,row.x & 255);mem.write(0xfcb4,row.x >>> 8);mem.write(0xf000,0x23);mem.write(0xf001,0xc1);
    const actual=exchangeGraphicsX(mem,{bc:row.inputBc,hl:0x7654,sp:0xf000,a:0xa5,f:row.flags});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b << 8)|row.c,hl:row.hl,sp:row.sp,pc:0xc123});
    assert.deepEqual([row.de,row.ix,row.iy],[0x5678,0x9abc,0xdef0]);
    const before = new Map([[0xeffc,row.stackBefore[0]],[0xeffd,row.stackBefore[1]],[0xeffe,row.stackBefore[2]],[0xefff,row.stackBefore[3]],[0xfcb3,row.x&255],[0xfcb4,row.x>>>8]]);
    const expected = [...before].filter(([address, value]) => mem.read(address) !== value).map(([address]) => [address, mem.read(address)]);
    assert.deepEqual(row.changes, expected);
  }
  console.log(`ROM $589b: ${results.length} cases matched A/F/BC/HL/SP, registers and RAM changes`);
} finally { if(browser) await browser.close(); await new Promise(resolve => server.close(resolve)); }
