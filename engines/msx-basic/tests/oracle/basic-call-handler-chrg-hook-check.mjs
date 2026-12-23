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
    for(const [start,end] of [[0x55a7,0x55f7],[0x7e1a,0x7e4a]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x55a8]) for(const input of ['', 'A', 'TURBO  :', 'THING(1)', 'ABCDEFGHIJKLMNO', 'ABCDEFGHIJKLMNOP']) for(const slot of [-1,0,5,63]) for(const flags of [0,0xff]) for(const carry of [0,1]) {
      const value=0,state=0,stack=0xf000;bus.write(0xff48,0x22);bus.write(0xff49,0xf0);bus.write(0xff4a,0xe2);bus.write(0xff4b,0xc9);bus.write(0xe2f0,0xff);bus.write(0xe2f1,0xff);bus.write(stack,0x23);bus.write(stack+1,0xc1);for(let i=0;i<input.length;i++)bus.write(0xe100+i,input.charCodeAt(i));bus.write(0xe100+input.length,0);for(let i=0;i<64;i++)bus.write(0xfcc9+i,i===slot?0x20:0);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=${value}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0,reads=0,calls=0;while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if([0x4055,0xc123].includes(pc))break;if(pc===0x000c||pc===0x001c){const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);if(pc===0x000c){const a=(reads++%2===0)?0x34:0x12;cpu.eval(`A=${a};`);}else{calls++;const f=(cpu.eval('F')&0xfe)|carry;cpu.eval(`F=${f};`);}cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);continue;}}cpu.busClockPulsesZ80(1);}
      if(cycles>=1000000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,state,flags,input,slot,carry,reads,calls,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  assert.ok(rows.some(row=>row.calls>0&&row.pc===0xc123), "no successful CALL");
  assert.ok(rows.some(row=>row.calls>0&&row.pc===0x4055), "no rejected CALL");
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const hook=(mem,state)=>{mem.write(0xe2f0,state.hl&255);mem.write(0xe2f1,state.hl>>>8);}; let actual=continueBasicExpression(memory,{pc:row.entry,a:row.value,f:row.flags,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000,ix:0x9abc,iy:0xdef0},{onCharacterHook:hook,stopAt:[0x4055,0xc123]});let reads=0,calls=0;for(let i=0;i<256&&[0x000c,0x001c].includes(actual.pc);i++){if(actual.pc===0x000c)actual.a=(reads++%2===0)?0x34:0x12;else{calls++;actual.f=(actual.f&0xfe)|row.carry;}actual.pc=memory.read(actual.sp)|(memory.read(actual.sp+1)<<8);actual.sp=(actual.sp+2)&65535;actual=continueBasicExpression(memory,actual,{onCharacterHook:hook,stopAt:[0x4055,0xc123]});}assert.equal(reads,row.reads);assert.equal(calls,row.calls);if(row.calls>0)assert.notEqual(memory.read(0xe2f0)|(memory.read(0xe2f1)<<8),0xffff,"H_CHRG did not run");
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc,ix:row.ix,iy:row.iy},`entry ${row.entry}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM CALL with machine H_CHRG: ${rows.length} cases matched, registers and 16 KiB RAM; real H_CHRG with explicit JS callback, RDSLT/CALSLT stubbed; IRQ disabled`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
