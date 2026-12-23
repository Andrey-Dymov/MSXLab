import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicMainLoopLine } from '../../src/rom/basic-main-loop-line.mjs';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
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
  const rows = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for(let address=0x4173;address<=0x41b3;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x4173,0x417c,0x4181,0x4184,0x4187,0x41a3,0x41ab]) for (const byte of [0,0x20,0x2a,49,57,65]) for (const de of [0,0x1234]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000;bus.write(stack,0x78);bus.write(stack+1,0x56);bus.write(stack+2,0xa5);bus.write(stack+3,0x3c);bus.write(0xff48,0xc9);bus.write(0xff48,0xc9);bus.write(0xff34,0xc9);bus.write(0xff20,0xc9);bus.write(0xff25,0xc9);bus.write(0xff2a,0xc9);bus.write(0xff2f,0xc9);
      bus.write(0xe0ff,65);bus.write(0xe100,byte);bus.write(0xe101,byte);bus.write(0xe102,65);bus.write(0xf6aa,byte);bus.write(0xf6af,0xa5);bus.write(0xf6b0,0xa5);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=${de}; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x4134,0x014a,0x4055,0x43e0,0x44d2,0x33ce,0x33d1,0x3377,0x334f,0x3362,0x3370,0x3371,0x3322,0x2e86,0x3347,0x2fa2,0x4eb8,0xff11,0x41b4,0x6d48];
      let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,byte,inputDE:de,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=stepBasicMainLoopLine(memory,{pc:row.entry,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:row.inputDE,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, byte ${row.byte}, de ${row.inputDE}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $4173–$41b3: ${rows.length} cases matched, registers and 16 KiB RAM; stopped at encoding, BIOS, hook or branch`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
