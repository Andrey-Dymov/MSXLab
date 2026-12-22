import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { selectBasicErrorHandler } from '../../src/rom/basic-error-handler-select.mjs';
import { enterBasicError } from '../../src/rom/basic-error-entry.mjs';
import { resetBasicStack } from '../../src/rom/reset-basic-stack.mjs';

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
    for(let address=0x406f;address<=0x40d2;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const line of [0x1234,0xffff]) for (const handler of [0,0x1234]) for (const active of [0,1]) for (const code of [0,0x3b,0xff]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000;bus.write(stack,0x9a);bus.write(stack+1,0xb6);
      bus.write(0xffb1,0xc9);bus.write(0xfeda,0xc9);bus.write(0xff5c,0xc9);bus.write(0xf415,0);bus.write(0xf419,0);bus.write(0xf41a,0);bus.write(0xf6b1,0);bus.write(0xf6b2,0xe5);bus.write(0xf41c,line&255);bus.write(0xf41d,line>>>8);bus.write(0xf6af,0x78);bus.write(0xf6b0,0xe1);bus.write(0xf6b3,line&255);bus.write(0xf6b4,line>>>8);
      bus.write(0xf6b9,handler&255);bus.write(0xf6ba,handler>>>8);bus.write(0xf6bb,active);
      for(const p of [0xf414,0xf6b7,0xf6b8,0xf6be,0xf6bf,0xf6c0,0xf6c1])bus.write(p,0xa5);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x406f; SP=${stack}; HL=0x9876; B=0x12; C=0x34; DE=${0x5600|code}; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while (!([0x40d3,0x4620].includes(cpu.eval('PC')) && cpu.eval('T') <= 0) && cycles++<10000)cpu.busClockPulsesZ80(1);
      if(cycles>=10000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({line,handler,active,code,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    let actual=enterBasicError(memory,{a:0x55,f:row.flags,bc:0x1234,hl:0x9876,de:0x5600|row.code,sp:0xf000,iff1:false,iff2:false});
    actual=resetBasicStack(memory,actual);actual=selectBasicErrorHandler(memory,actual);
    delete actual.iff1;delete actual.iff2;
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`line ${row.line}, handler ${row.handler}, active ${row.active}, code ${row.code}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $406f → $62f0 → $40a4: ${rows.length} cases matched, registers and 16 KiB RAM; stopped at abort or user handler`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
