import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBiosPlayDispatch } from '../../src/core/bios-play-dispatch.mjs';
import { executeBiosPlayInterrupt } from '../../src/core/bios-play-interrupt.mjs';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';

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
    const cpu = machine.eval('cpu'), bus = machine.eval('bus'), psg=machine.psg;
    for(const [from,to] of [[0x0c73,0x0c8f],[0x113b,0x1149],[0x1470,0x1476]])for(let address=from;address<=to;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const mask of [1,2,3,4,5,6,7]) for(const packet of [[0x20,3,0x8c],[0x40,4,0x04,0x44],[0x60,5,0xc0,0x12,0x34],[0xff]]) {
      const stack=0xf000,hl=0xe100;bus.write(0xfb3f,mask);bus.write(0xfc9e,0xff);bus.write(0xfc9f,0xff);
      for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(0);bus.write(0xf3f3,0x59);bus.write(0xf3f4,0xf9);for(let n=0;n<3;n++){const v=0xfb41+n*37;bus.write(v,1);bus.write(v+1,0);const q=0xf959+n*6,b=0xf975+n*128;bus.write(q,packet.length);bus.write(q+1,0);bus.write(q+2,0);bus.write(q+3,127);bus.write(q+4,b);bus.write(q+5,b>>>8);packet.forEach((value,i)=>bus.write(b+1+i,value));}bus.write(0xfb40,0);
      bus.write(stack,0x23);bus.write(stack+1,0xc1);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x0c73; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0xaa; F=0x55; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===0x0c90 && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`Routine timeout mask=${mask} packet=${packet} pc=${cpu.eval('PC').toString(16)} sp=${cpu.eval('SP').toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({mask,packet,before,changes,psg:psg.eval('register.slice()'),selected:psg.eval('registerAddress'),a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const psg=new PsgRegisters();for(let i=0;i<16;i++){psg.write(0xa0,i);psg.write(0xa1,0);}psg.write(0xa0,0);
    let actual=executeBiosPlayInterrupt(memory,{pc:0x0c73,a:0xaa,f:0x55,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000},psg);
    delete actual.iff1;delete actual.iff2;
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`mask ${row.mask}, packet ${row.packet}`);
    assert.deepEqual(Array.from(psg.registers),row.psg,`PSG mask ${row.mask}, packet ${row.packet}`);
    assert.equal(psg.selected,row.selected);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`PAL BIOS IRQ music dispatch through packet and PSG: ${rows.length} cases matched, registers and 16 KiB RAM; expired counters, synthetic voice queues; external IRQ cadence and keyboard handler remain boundaries`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
