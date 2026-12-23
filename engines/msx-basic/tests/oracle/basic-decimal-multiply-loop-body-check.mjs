import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicDecimalMultiplyLoopBody } from '../../src/rom/basic-decimal-multiply-loop-body.mjs';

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
    for(const [start,end] of [[0x284a,0x2889]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x284a,0x2852,0x2858,0x285d,0x2863,0x286d,0x2871,0x287c,0x2883]) for (const left of [0,1,0x80,0xff]) for(const right of [0,1,0x80,0xff]) for(const flags of [0,0xff]) {
      const stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);for(let i=0;i<9;i++){bus.write(0xf847+i,(i*17+left)&255);bus.write(0xf7f6+i,(i*13+right)&255);}bus.write(0xf847,left);bus.write(0xf7f6,right);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xf80d; B=0x12; C=0x34; DE=0xf84e; IX=0x9abc; IY=0xdef0; A=${left}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=({0x284a:[0x2852],0x2852:[0x2858],0x2858:[0x2863,0x2871,0x285d],0x285d:[0x2858],0x2863:[0x2761],0x286d:[0x285d],0x2871:[0x2efe],0x287c:[0x2852,0xc123],0x2883:[0x26fa]})[entry];let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,left,right,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=stepBasicDecimalMultiplyLoopBody(memory,{pc:row.entry,a:row.left,f:row.flags,bc:0x1234,hl:0xf80d,de:0xf84e,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`left ${row.left}, right ${row.right}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM multiplication loop body $284a–$2889: ${rows.length} cases matched, registers and 16 KiB RAM; digit scan, bit tests and BCD helper dispatch`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
