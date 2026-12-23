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
    const machine = WMSX.room.machine; machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (const [start,end] of [[0x4001,0x400a],[0x44de,0x44df],[0x487b,0x487f]]) for (let address=start; address<=end; address++) if(bus.read(address)!==expected[address]) throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x4001]) for (const value of [0,1,0xff,0x34]) for (const address of [0,1,0x7fff,0xffff]) for (const flags of [0,1,0x40,0x41]) for (const active of [0,1,0xff]) {
      const stack=0xf000; bus.write(stack,0x23); bus.write(stack+1,0xc1); bus.write(stack+2,0x78); bus.write(stack+3,0x56); bus.write(0xf6bb,active); bus.write(0xf41c,value); bus.write(0xf41d,value); bus.write(0xf6a3,0x67); bus.write(0xf6a4,0x89);
      bus.write(0xf663,2);bus.write(0xf7f8,address);bus.write(0xf7f9,address>>>8);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset(); cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=0x43; C=0x21; DE=${value}; A=${value}; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=1; ackINT=false; T=-1;`);
      const originalInput=bus.input, originalOutput=bus.output; const writes=[], reads=[];
      bus.input=port=>{reads.push(port);return value;}; bus.output=(port,byte)=>writes.push([port,byte]);
      const stops=[0xc123];
      let cycles=0; while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000) cpu.busClockPulsesZ80(1);
      if(cycles>=100000) throw new Error(`timeout ${entry.toString(16)} pc=${cpu.eval('PC').toString(16)}`);
      bus.input=originalInput; bus.output=originalOutput;
      const changes=[]; for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i); if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,address,flags,active,before,changes,writes,reads,a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value,f:row.flags,bc:0x4321,hl:0xe100,de:row.value,sp:0xf000};
    const writes=[], reads=[]; const actual=continueBasicExpression(memory,input,{portIO:{input:port=>{reads.push(port);return row.value;},output:(port,value)=>writes.push([port,value])},stopAt:[0xc123]});
    assert.deepEqual(reads,row.reads);assert.deepEqual(reads,[row.address]);
    assert.equal(memory.read(0xf663),2);assert.equal(memory.read(0xf7f8),row.value);assert.equal(memory.read(0xf7f9),0);
    assert.deepEqual(writes,row.writes,`I/O mismatch entry ${row.entry.toString(16)}`);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:row.bc,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry.toString(16)}, value ${row.value}, active ${row.active}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    const actualRam=memory.buffer(0xc000,0x4000);const diffs=[];for(let i=0;i<expected.length;i++)if(actualRam[i]!==expected[i])diffs.push([i+0xc000,actualRam[i],expected[i]]);assert.deepEqual(diffs,[],`RAM mismatch entry=${row.entry.toString(16)} value=${row.value} flags=${row.flags}`);
  }
  console.log(`ROM BASIC INP from evaluated integer address: ${rows.length} cases matched, registers and 16 KiB RAM; address expression is pre-evaluated; real port devices remain boundaries`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
