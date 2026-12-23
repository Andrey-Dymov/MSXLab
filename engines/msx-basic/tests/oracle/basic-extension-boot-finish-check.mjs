import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicExtensionBootFinish } from '../../src/rom/basic-extension-boot-finish.mjs';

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
    for(const [start,end] of [[0x7dbe,0x7e19]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x7dbe,0x7dd5,0x7de0,0x7de1,0x7dee,0x7df6,0x7df9,0x7dfc,0x7e03,0x7e09,0x7e14,0x7e17]) for(const value of [0,1,0x40,0x80,0xff]) for(const flags of [0,1]) for(const state of [0,1]) {
      const stack=0xf000;bus.write(stack,0);bus.write(stack+1,0xe2);bus.write(stack+2,0x23);bus.write(stack+3,0xc1);bus.write(stack+4,0x45);bus.write(stack+5,0xc3);bus.write(stack+6,0x56);bus.write(stack+7,0xc4);bus.write(0xe200,2);bus.write(0xe201,(value&1)?0x34:0x35);bus.write(0xe202,0x12);bus.write(0xe203,0x10);bus.write(0xe204,0);bus.write(0xe205,value&255);bus.write(0xf663,state);bus.write(0xf6a7,0x10);bus.write(0xf6a8,0xe2);bus.write(0xe210,value&255);bus.write(0xe200,value&255);bus.write(0xe201,value&255);bus.write(0xe220,(value>>>8)&255);bus.write(0xf85f,value&7);bus.write(0xe100,value&255);bus.write(0xf6c0,value&255);bus.write(0xf6c1,value>>>8);bus.write(0xf6be,0x34);bus.write(0xf6bf,0x12);bus.write(0xf6a6,value&255);bus.write(0xf7f8,0x10);bus.write(0xf7f9,0xe2);bus.write(0xe210,value&255);bus.write(0xe1ff,value&255);bus.write(0xe200,0x5e);bus.write(0xe201,state?0x40:0);bus.write(0xe202,0x5e);bus.write(0xfcbd,value&255);bus.write(0xfcaf,value&255);bus.write(0xfcbf,0x23);bus.write(0xfcc0,0xc1);bus.write(0xf3e9,7);bus.write(0xf3ea,15);bus.write(0xf864,0);bus.write(0xf865,0xe2);bus.write(0xfb36,[0,1,0xf0,0][[0,1].indexOf(state)]);bus.write(0xfb37,[0xf0,0xf0,0xef,0xf1][[0,1].indexOf(state)]);bus.write(0xfb3f,state);bus.write(0xf6c2,value&255);bus.write(0xf6c3,value>>>8);bus.write(0xf674,state);bus.write(0xf675,(state+1)&255);bus.write(0xfb3b,state);bus.write(0xfc9b,state===3?3:0);bus.write(0xfb35,state===3?0x83:state===4?0x80:0);bus.write(0xe200,state);bus.write(0xf699,0);bus.write(0xf69a,0xe4);
      const initialHL=entry===0x7dbe&&state?0x9000:0xe200;bus.write(0xe200,value&255);if(entry===0x7dee){bus.write(stack,0x23);bus.write(stack+1,0xc1);}
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=${initialHL}; B=${state}; C=${value&255}; DE=${value}; IX=0x9abc; IY=0xdef0; A=${value&255}; F=${flags}; IFF1=1; ackINT=false; T=-1;`);
      const stops=[0x7d87,0x7dd5,0x7de0,0x7d82,0x7de1,0x7d7e,0x7dee,0x7df6,0x7e2a,0x0024,0x0020,0x7e09,0x7e14,0x629a,0x4601,0xc123].filter(x=>x!==entry);let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`timeout ${entry.toString(16)} ${value} ${flags} PC=${cpu.eval('PC').toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,state,flags,before,changes,initialHL,slotLow:bus.read(0x8008),slotHigh:bus.read(0x8009),a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),iff1:!!cpu.eval('IFF1')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value&255,f:row.flags,bc:(row.state<<8)|(row.value&255),hl:row.initialHL,de:row.value,sp:0xf000,iff1:true};
    memory.write(0x8008,row.slotLow);memory.write(0x8009,row.slotHigh);
    const actual=stepBasicExtensionBootFinish(memory,input);
    delete actual.iff2;
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc,iff1:row.iff1},`entry ${row.entry}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    const actualRam=memory.buffer(0xc000,0x4000);const diffs=[];for(let i=0;i<expected.length;i++)if(actualRam[i]!==expected[i])diffs.push([i+0xc000,actualRam[i],expected[i]]);assert.deepEqual(diffs,[],`RAM mismatch entry=${row.entry.toString(16)} value=${row.value} flags=${row.flags}`);
  }
  console.log(`ROM BASIC extension boot finish $7dbe–$7e19: ${rows.length} cases matched, registers and 16 KiB RAM; slot and BIOS calls remain boundaries`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
