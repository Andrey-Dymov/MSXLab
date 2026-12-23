import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { prepareBiosScreenColor } from '../../src/core/bios-screen-color-start.mjs';
import { beginBiosVdpRegisterWrite } from '../../src/core/bios-vdp-register-write.mjs';
import { VdpVram } from '../../src/core/vdp-vram.mjs';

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
    for(const [start,end] of [[0x057f,0x0587],[0x0824,0x083a]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const value of [0,1,9,10,31,32,64,95,99,127,255]) for(const bc of [0,1,7]) for(const entry of [0x0824,0x0832]) for(const flags of [0,0xff]) {
      const state=0,length=0,distance=0,stack=0xf000;bus.write(0xf3e9,value&255);bus.write(0xf3ea,(value*7)&255);bus.write(0xf3eb,(value*13)&255);cpu.eval('INT=1; ackINT=false;');machine.vdp.eval("for(let i=0;i<0x4000;i++)vram[i]=(i*17+3)&255; register.fill(0); status.fill(0); vramPointer=0; dataFirstWrite=null; dataPreRead=0;");machine.vdp.input99();bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xf7f8,value&255);bus.write(0xf7f9,value>>8);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=${value}; B=${value}; C=${bc}; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x0588];let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`Routine timeout PC=${cpu.eval('PC').toString(16)} value=${value} bc=${bc} flags=${flags}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,state,flags,bc:(value<<8)|bc,length,distance,before,changes,vram:machine.vdp.eval("vram.slice(0,0x4000)"),vdpState:{pointer:machine.vdp.eval("vramPointer"),first:machine.vdp.eval("dataFirstWrite"),preRead:machine.vdp.eval("dataPreRead"),registers:machine.vdp.eval("register.slice(0,8)")},iff1:!!cpu.eval("IFF1"),a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const vdp=new VdpVram();for(let i=0;i<0x4000;i++)vdp.writeVram(i,(i*17+3)&255);const actual=beginBiosVdpRegisterWrite(prepareBiosScreenColor(memory,{pc:row.entry,a:0x55,f:row.flags,bc:row.bc,hl:row.value,de:0xe200,sp:0xf000}),vdp);assert.equal(actual.iff1,row.iff1);delete actual.iff1;delete actual.iff2;assert.deepEqual(vdp.state,row.vdpState);assert.deepEqual(Array.from(vdp.vram),Array.from(row.vram));
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`MSX1 BIOS screen color $0824/$0832 → WRTVDP $057F–$0587: ${rows.length} cases matched, registers and 16 KiB RAM; VDP register 7; stops before EI, IRQ not tested`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
