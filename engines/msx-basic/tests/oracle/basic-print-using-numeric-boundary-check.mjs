import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicPrintUsingNumericScan } from '../../src/rom/basic-print-using-numeric-scan.mjs';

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
    for(const [start,end] of [[0x612d,0x6172]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x612d,0x6136,0x613d,0x613e,0x6141,0x6144,0x615e,0x6169]) for(const count of [0,1,2,127,128,255]) for(const value of [0x0023,0x0024,0x002e,0x002c,0x00ff]) for(const flags of [0,0xff]) {
      const state=0,stack=0xf000;bus.write(stack,flags);bus.write(stack+1,value&255);bus.write(stack+2,0x23);bus.write(stack+3,0xc1);bus.write(0xe200,2);bus.write(0xe201,(value&1)?0x34:0x35);bus.write(0xe202,0x12);bus.write(0xe203,0x10);bus.write(0xe204,0);bus.write(0xe205,value&255);bus.write(0xf663,2);bus.write(0xf6a6,value&255);bus.write(0xe200,value&255);bus.write(0xe201,value&255);bus.write(0xe202,0x12);bus.write(0xfcbd,value&255);bus.write(0xf3e9,7);bus.write(0xf3ea,15);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe200; B=${count}; C=0x34; DE=${value}; IX=0x9abc; IY=0xdef0; A=${value&255}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x6136,0x613e,0x6141,0x6144,0x6192,0x6169,0x6173,0x60f2];let cycles=0;while(!(cycles>0 && stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,count,state,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value&255,f:row.flags,bc:(row.count<<8)|0x34,hl:0xe200,de:row.value,sp:0xf000};
    const actual=stepBasicPrintUsingNumericScan(memory,input);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, count ${row.count}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM PRINT USING numeric scan $612d–$6172: ${rows.length} cases matched, registers and 16 KiB RAM; field-count boundaries and fractional field scan`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
