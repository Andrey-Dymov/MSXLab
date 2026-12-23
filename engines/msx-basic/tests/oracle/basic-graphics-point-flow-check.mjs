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
    for(const [start,end] of [[0x579c,0x57e4]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const mode of [0x5803]) for (const inBounds of [0,1]) for (const input of [[0x28,0x12,0x2c,0x13,0x29,0],[0xdc,0x28,0x13,0x2c,0x12,0x29,0],[0x28,0x11,0x2c,0x11,0x29,0],[0x28,0x0f,42,0x2c,0x0f,99,0x29,0],[0x28,0x12,0x2c,0x13,0x29,0x2c,0x14,0]]) for(const flags of [0,1,0x40,0xff]) {
      const entry=mode,value=0,state=0,stack=0xf000;bus.write(0xfcaf,2);bus.write(0xf3e9,7);bus.write(0xf3ea,15);bus.write(stack,0x23);bus.write(stack+1,0xc1);for(const hook of [0xff48,0xff43,0xff66,0xff6b,0xff52,0xff9d,0xff70,0xff75,0xff7a,0xff93])bus.write(hook,0xc9);for(let i=0;i<input.length;i++)bus.write(0xe100+i,input[i]);for(const [p,v] of [[0xfcb7,100],[0xfcb9,200],[0xf6c6,0xe500],[0xf678,0xf67a],[0xf69b,0xe000]]){bus.write(p,v&255);bus.write(p+1,v>>8);}
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe0ff; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=${value}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;const calls=[];while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if([0x4055,0x475a,0xc123].includes(pc))break;if([0x0114,0x010e,0x0111,0x011d,0x0117].includes(pc)){calls.push([pc,cpu.eval('A'),(cpu.eval('B')<<8)|cpu.eval('C'),cpu.eval('DE')]);const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8),f=(cpu.eval('F')&0xfe)|(pc===0x010e?inBounds:(cpu.eval('F')&1));if(pc===0x0114)cpu.eval('A=90; HL=0x4567;');if(pc===0x011d)cpu.eval('A=5;');cpu.eval(`F=${f}; PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);continue;}}cpu.busClockPulsesZ80(1);}
      if(cycles>=1000000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,state,flags,input,inBounds,calls,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  assert.ok(rows.every(row=>row.pc===0xc123),"coordinate expression did not finish");
  for(const row of rows){const ram=Uint8Array.from(row.before);for(const change of row.changes)ram[change.address-0xc000]=change.value;const word=p=>ram[p-0xc000]|(ram[p-0xc000+1]<<8);assert.equal(word(0xf7f8),row.inBounds?5:65535);for(const p of [0xfcb3,0xfcb5,0xfcb7,0xfcb9])assert.deepEqual([ram[p-0xc000],ram[p-0xc000+1]],[row.before[p-0xc000],row.before[p-0xc000+1]]);}
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    let actual=continueBasicExpression(memory,{pc:row.entry,a:row.value,f:row.flags,bc:0x1234,hl:0xe0ff,de:0xe200,sp:0xf000,ix:0x9abc,iy:0xdef0},{stopAt:[0x4055,0x475a,0xc123]});
    const calls=[];for(let i=0;i<32&&[0x0114,0x010e,0x0111,0x011d,0x0117].includes(actual.pc);i++){calls.push([actual.pc,actual.a,actual.bc,actual.de]);if(actual.pc===0x0114){actual.a=90;actual.hl=0x4567;}if(actual.pc===0x011d)actual.a=5;if(actual.pc===0x010e)actual.f=(actual.f&0xfe)|row.inBounds;actual.pc=memory.read(actual.sp)|(memory.read(actual.sp+1)<<8);actual.sp=(actual.sp+2)&65535;actual=continueBasicExpression(memory,actual,{stopAt:[0x4055,0x475a,0xc123]});}assert.deepEqual(calls,row.calls);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc,ix:row.ix,iy:row.iy},`entry ${row.entry}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM POINT flow: ${rows.length} cases matched, registers and 16 KiB RAM; coordinates, preserved position and video BIOS calls`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
