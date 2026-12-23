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
    for(const [start,end] of [[0x5284,0x5360]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    const samples=[[],[0x41,0x42],[0x22,0x41,0x3a,0x42,0x22],[0x81,0x20,0x41],[0x91,0x20,0x22,0x48,0x49,0x22],[0x8f,0x20,0x41,0x42],[0x3a,0x8f,0xe6,0x41],[0x84,0x20,0x41,0x3a,0x91],[0x91,0x20,0x12],[0x91,0x20,0x0f,0x19],[0x91,0x20,0x11],[0x91,0x20,0x1c,0x2c,0x01],[0x91,0x20,0x1c,0xff,0xff],[0x91,0x20,0x0b,0x34,0x12],[0x91,0x20,0x0c,0xab,0xcd],[0x91,0x20,0x0c,0x00,0x00],[0x91,0x20,0x0b,0xff,0xff],[0x91,0x20,0x1d,0x41,0x10,0x00,0x00],[0x91,0x20,0x1f,0x41,0x10,0,0,0,0,0,0],[0x91,0x20,0x1d,0,0,0,0],[0x91,0x20,0x1d,0x41,0x12,0x50,0],[0x91,0x20,0x1d,0x43,0x12,0x34,0x56],[0x91,0x20,0x1f,0x41,0x12,0x34,0x56,0x78,0,0,0]];
    for (const input of samples) for(const state of [0,1,2,4,0xff]) for(const flags of [0,0xff]) {
      const stack=0xf000;bus.write(stack,0);bus.write(stack+1,0xe0);bus.write(stack+2,0xfa);bus.write(stack+3,0xff);bus.write(0xe000,0);bus.write(0xe001,0);bus.write(0xfee9,0xc9);bus.write(0xf664,state);bus.write(0xff8e,0xc9);bus.write(0xff48,0xc9);for(let i=0;i<input.length;i++)bus.write(0xe100+i,input[i]);bus.write(0xe100+input.length,0);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x526d; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;const emitted=[];while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x411f)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)emitted.push(cpu.eval('A'));const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}}cpu.busClockPulsesZ80(1);}
      if(cycles>=1000000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({input,state,flags,emitted,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    let actual=continueBasicExpression(memory,{pc:0x526d,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000});
    const emitted=[];for(let i=0;i<1000&&[0x0018,0x014a].includes(actual.pc);i++){if(actual.pc===0x0018)emitted.push(actual.a);else{actual.a=0;actual.f=0x44;}actual.pc=memory.read(actual.sp)|(memory.read(actual.sp+1)<<8);actual.sp=(actual.sp+2)&65535;actual=continueBasicExpression(memory,actual);}assert.deepEqual(emitted,row.emitted);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`input ${row.input}, state ${row.state}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    const actualRam=memory.buffer(0xc000,0x4000); const differences=[]; for(let i=0;i<expected.length;i++) if(actualRam[i]!==expected[i]) differences.push([`$${(i+0xc000).toString(16)}`,actualRam[i],expected[i]]); assert.deepEqual(differences,[],`RAM mismatch for ${row.input}`);
  }
  console.log(`ROM LIST decoded line output: ${rows.length} cases matched, registers and 16 KiB RAM; text, keywords, numeric constants and newline`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
