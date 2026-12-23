import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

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
    for(const [start,end] of [[0x6829,0x6860]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const input of [[0x53,0x28,0x11,0x2c,0x0f,65,0x29,0],[0x53,0x28,0x14,0x2c,0x0f,65,0x29,0],[0x53,0x28,0x15,0x2c,0x22,90,0x22,0x29,0],[0x53,0x28,0x14,0x2c,0x22,0x22,0x29,0]]) for(const flags of [0,0x40]) {
      const entry=0x6829,value=0,state=0,stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(stack+2,0x34);bus.write(stack+3,0xc2);bus.write(stack+4,0x45);bus.write(stack+5,0xc3);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf674,0);bus.write(0xf675,0xe3);bus.write(0xf69b,0);bus.write(0xf69c,0xe4);bus.write(0xff93,0xc9);bus.write(0xff9d,0xc9);bus.write(0xff48,0xc9);bus.write(0xff66,0xc9);bus.write(0xff6b,0xc9);bus.write(0xff70,0xc9);bus.write(0xff75,0xc9);bus.write(0xff7a,0xc9);for(let i=0;i<input.length;i++)bus.write(0xe100+i,input[i]);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=${value>>>8}; C=0x34; DE=${value}; IX=0x9abc; IY=0xdef0; A=${value&255}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0xc123,0x66b6,0x475a,0x406f,0x4067,0x4055].filter(x=>x!==entry);let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`Routine timeout entry=${entry.toString(16)} value=${value} pc=${cpu.eval('PC').toString(16)} sp=${cpu.eval('SP').toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,state,flags,input,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value&255,f:row.flags,bc:(row.value&0xff00)|0x34,hl:0xe100,de:row.value,sp:0xf000};
    const actual=continueBasicExpression(memory,input,{stopAt:[0xc123,0x66b6,0x475a,0x406f,0x4067,0x4055]});
    if(row.input[4]===0x22 && row.input[5]===0x22)assert.equal(row.pc,0x475a,'empty string argument must fail');
    else {assert.equal(row.pc,0xc123,'STRING$ did not return');const descriptor=memory.read(0xf7f8)|(memory.read(0xf7f9)<<8);const length=memory.read(descriptor),address=memory.read(descriptor+1)|(memory.read(descriptor+2)<<8);const text=Array.from({length},(_,i)=>String.fromCharCode(memory.read(address+i))).join('');assert.equal(text,(row.input[4]===0x22?'Z':'A').repeat(row.input[2]-0x11));}
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM linked STRING$ $6829–$6860: ${rows.length} cases matched, registers and 16 KiB RAM; numeric and string input`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
