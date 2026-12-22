import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { warmRestartBasic } from '../../src/rom/basic-warm-restart.mjs';
import { stepBasicPrompt } from '../../src/rom/basic-prompt.mjs';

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
    for(let address=0x409b;address<=0x40a3;address++)if(bus.read(address)!==expected[address])throw new Error('Different warm restart ROM');
    for(let address=0x411e;address<=0x4133;address++)if(bus.read(address)!==expected[address])throw new Error('Different prompt ROM');
    for(let address=0x3fd7;address<0x4000;address++)if(bus.read(address)!==expected[address])throw new Error('Different prompt text ROM');
    const results=[];
    for (const entry of [0x409b,0x409e,0x411e,0x411f,0x4122,0x4125,0x4128,0x412b,0x412e]) for (const mode of [0,1]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);
      for(const address of [0xfeda,0xff5c,0xff48,0xff9d])bus.write(address,0xc9);
      bus.write(0xf85f,3);bus.write(0xf860,0);bus.write(0xf861,0xe0);bus.write(0xe000,0);bus.write(0xe001,0xe1);bus.write(0xe100,0);bus.write(0xf87c,0);bus.write(0xf6a7,0x78);bus.write(0xf6a8,0x56);bus.write(0xf6b1,0);bus.write(0xf6b2,0xe5);bus.write(0xf415,mode);bus.write(0xf661,mode);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf7f8,0);bus.write(0xf7f9,0);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=0x40; C=0xa4; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=entry<0x411e?[0x411e,0x40a4,0x00a5]:[0x00d2,0x6f8f,0xfe4e,0xfe62,0x6e7d,0xff07,0x7328,0x0018,0x4134,0x406f,0x00a5];
      let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,mode,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=(row.entry<0x411e?warmRestartBasic:stepBasicPrompt)(memory,{pc:row.entry,a:0x55,f:row.flags,bc:0x40a4,hl:0xe100,de:0x5678,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, mode ${row.mode}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM warm restart and prompt: ${rows.length} cases matched, registers and 16 KiB RAM; stopped at machine or unported routine`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
