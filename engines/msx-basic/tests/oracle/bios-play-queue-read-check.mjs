import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { readBiosPlayQueue } from '../../src/core/bios-play-queue-read.mjs';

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
    for(let address=0x14ad;address<=0x150f;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x11e2,0x14ad]) for (const byte of [0,1,2]) for(const c of [0,1,2,3,4,5]) for(const flags of [0,0x55,0xaa,0xff]) {
      const next=flags===0?0x4c:0x58,stack=0xf000,hl=0xe100;bus.write(0xff48,0xc9);bus.write(hl,byte);bus.write(hl+1,next);
      bus.write(0xf3f3,0x59);bus.write(0xf3f4,0xf9);for(let n=0;n<3;n++){const q=0xf959+n*6;bus.write(q,[0,0,126,0,127,3][c]);bus.write(q+1,[0,1,127,127,5,1][c]);bus.write(q+2,c===5?2:0);bus.write(q+3,127);const b=0xf975+n*128;bus.write(q+4,b);bus.write(q+5,b>>>8);for(let i=0;i<128;i++)bus.write(b+i,(i+n)&255);if(c===4)bus.write(b+6,0);}bus.write(0xfb3e,byte);bus.write(0xf972,0x66);bus.write(stack,0x23);bus.write(stack+1,0xc1); const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=${hl|c}; B=0x12; C=${c}; DE=0xe2ab; IX=0x9abc; IY=0xdef0; A=${byte}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0xc123];let cycles=0;
      while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,byte,c0:c,next,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=readBiosPlayQueue(memory,{pc:row.entry,a:row.byte,f:row.flags,bc:0x1200|row.c0,hl:0xe100|row.c0,de:0xe2ab,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`byte ${row.byte}, next ${row.next}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`PAL BIOS music GETQ $11E2/$14AD: ${rows.length} cases matched, registers and 16 KiB RAM; empty/nonempty, wrapped and backup queues, flags`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
