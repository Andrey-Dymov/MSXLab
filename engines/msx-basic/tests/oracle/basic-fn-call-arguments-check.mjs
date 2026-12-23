import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicFnArguments } from '../../src/rom/basic-fn-call-arguments.mjs';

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
    for(const [start,end] of [[0x5069,0x50a8]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x5069,0x5071,0x507b,0x5086,0x508b,0x5093,0x50a1,0x50a7]) for(const value of [0,0x29,0x2c,0x41,0xff]) for(const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000;bus.write(stack,0);bus.write(stack+1,0xe1);bus.write(stack+2,0x34);bus.write(stack+3,0x12);bus.write(0xf663,4);bus.write(0xf6bc,0);bus.write(0xf6bd,0xe1);bus.write(0xf69d,0);bus.write(0xf69e,0xe1);bus.write(0xe100,value);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x5ea4,0x4c64,0x517a,0x625e,0x2f10,0x50ad,0x0008,0x5069];let cycles=0;while(!(cycles>0 && stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=stepBasicFnArguments(memory,{pc:row.entry,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, value ${row.value}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM FN argument setup $5069–$50a8: ${rows.length} cases matched, registers and 16 KiB RAM; argument evaluation, type conversion and stack boundaries`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
