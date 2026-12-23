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
    for(const [start,end] of [[0x689a,0x68ba]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x689a]) for(const value of [0,7,32]) for(const count of [0,1,3,7,255]) for(const limit of [-1,0,1,3,7]) for(const flags of [0]) for(const state of [0,1]) {
      const stack=0xf000,descriptor=state?0xf67a:0xe200;bus.write(stack,count);bus.write(stack+1,0);bus.write(stack+2,descriptor&255);bus.write(stack+3,descriptor>>>8);bus.write(stack+4,0x45);bus.write(stack+5,0xc3);bus.write(0xf663,3);bus.write(descriptor,value);bus.write(descriptor+1,0);bus.write(descriptor+2,0xe6);for(let i=0;i<value;i++)bus.write(0xe600+i,65+(i%26));bus.write(0xe300,limit<0?0x29:0x2c);bus.write(0xe301,limit<0?0:0x11+limit);bus.write(0xe302,0x29);bus.write(0xe303,0);bus.write(0xf678,state?0x7d:0x7a);bus.write(0xf679,0xf6);bus.write(0xf674,0);bus.write(0xf675,0xe3);bus.write(0xf69b,0);bus.write(0xf69c,0xe5);bus.write(0xff9d,0xc9);bus.write(0xff48,0xc9);for(const h of [0xff66,0xff6b,0xff70,0xff75,0xff7a,0xff93])bus.write(h,0xc9);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe200; B=${value>>>8}; C=0x34; DE=0xe300; IX=0x9abc; IY=0xdef0; A=${value&255}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0xc345,0x66b6,0x475a,0x406f,0x4067,0x4055].filter(x=>x!==entry);let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`Routine timeout entry=${entry.toString(16)} value=${value} pc=${cpu.eval('PC').toString(16)} sp=${cpu.eval('SP').toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,count,limit,state,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value&255,f:row.flags,bc:(row.value&0xff00)|0x34,hl:0xe200,de:0xe300,sp:0xf000};
    const actual=continueBasicExpression(memory,input,{stopAt:[0xc345,0x66b6,0x475a,0x406f,0x4067,0x4055]});
    if(row.count===0){assert.equal(row.pc,0x475a,'zero position must fail');}else {assert.equal(row.pc,0xc345,'slice did not return');
    const descriptor=memory.read(0xf7f8)|(memory.read(0xf7f9)<<8),length=memory.read(descriptor),address=memory.read(descriptor+1)|(memory.read(descriptor+2)<<8);
    const result=Array.from({length},(_,i)=>String.fromCharCode(memory.read(address+i))).join('');
    const source=Array.from({length:row.value},(_,i)=>String.fromCharCode(65+i%26)).join('');
    assert.equal(result,source.slice(row.count-1,row.limit<0?undefined:row.count-1+row.limit));}
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM linked MID$ $689a–$68ba: ${rows.length} cases matched, registers and 16 KiB RAM; explicit and omitted lengths, temporary and permanent descriptors`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
