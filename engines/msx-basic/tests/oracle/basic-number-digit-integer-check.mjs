import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { accumulateBasicIntegerDigit } from '../../src/rom/basic-number-digit-integer.mjs';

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
    for(let address=0x33a9;address<=0x33cd;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const type of [2,4,8]) for(const value of [0,1,123,3275,3276,3277,32767,65535]) for(const digit of [0,1,9]) for(const flags of [0,0xff]) {
      const stack=0xf000,hl=0xe100;bus.write(0xf663,type);bus.write(0xf7f8,value&255);bus.write(0xf7f9,value>>>8);
      for(const [offset,v] of [[0,0xa9],[1,0x33],[2,0],[3,digit],[4,0],[5,0xe1],[6,0xff],[7,0],[8,0],[9,0]])bus.write(stack+offset,v);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x28; SP=${stack}; HL=${hl}; B=0; C=0xff; DE=0x1234; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x33ce,0x33d1,0x32b3];let cycles=0;
      while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({type,value,digit,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),outc:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=accumulateBasicIntegerDigit(memory,{pc:0x28,a:0x55,f:row.flags,bc:0x00ff,hl:0xe100,de:0x1234,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.outc,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`type ${row.type}, value ${row.value}, digit ${row.digit}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $33a9–$33cd: ${rows.length} cases matched, registers and 16 KiB RAM; integer accumulation and real/overflow boundaries`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
