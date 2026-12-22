import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { setupBasicStringOutput } from '../../src/rom/setup-basic-string-output.mjs';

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
    for(let address=0x667b;address<=0x6680;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    for(let address=0x146a;address<=0x146f;address++)if(bus.read(address)!==expected[address])throw new Error('Different BIOS comparator');
    const results=[];
    for (const entry of [0x667b]) for (const descriptor of [0xf67a,0xe100]) for (const freetop of [0xe100,0xe200]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xff9d,0xc9);
      bus.write(0xf678,0x7d);bus.write(0xf679,0xf6);bus.write(0xf67a,3);bus.write(0xf67b,1);bus.write(0xf67c,0xe1);
      bus.write(0xe100,4);bus.write(0xf69b,freetop&255);bus.write(0xf69c,freetop>>>8);bus.write(0xf7f8,descriptor&255);bus.write(0xf7f9,descriptor>>>8);
      const hl=entry===0x67d6?descriptor:0x9876,de=entry===0x67d7||entry===0x67ee?descriptor:0x1234;
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=${hl}; B=0x21; C=0x34; DE=${de}; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===0x6681 && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,descriptor,freetop,inputHL:hl,inputDE:de,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=setupBasicStringOutput(memory,{pc:row.entry,a:0x55,f:row.flags,bc:0x2134,hl:row.inputHL,de:row.inputDE,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, descriptor ${row.descriptor}, freetop ${row.freetop}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $667b → $67d3 → $2ee1: ${rows.length} cases matched, registers and 16 KiB RAM; default H_FRET; stopped before output loop`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
