import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { dispatchBasicDirectToOutputBios } from '../../src/rom/basic-direct-dispatch-flow.mjs';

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
    for(let address=0x4640;address<=0x4665;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const input of [[0x91,0],[0x91,0x12,0],[0x91,0x12,0xf1,0x12,0],[0x91,0x0f,42,0],[0x91,0x22,65,0x22,0],[0x91,0x2c,0],[0x91,0x3b,0],[0x91,0xe4,0],[0x91,0xdb,0],[0x91,0xdf,0],[0x91,0x23,0x31,0]]) for(const flags of [0x40,0x41,0x54,0xff]) {
      const stack=0xf000,hl=0xe100;bus.write(0xff48,0xc9);bus.write(0xff43,0xc9);bus.write(0xf87c,1);bus.write(0xff66,0xc9);bus.write(0xff6b,0xc9);bus.write(0xff52,0xc9);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf6c6,0);bus.write(0xf6c7,0xe5);bus.write(hl,0);for(let i=0;i<input.length;i++)bus.write(hl+1+i,input[i]);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x6d4b; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=0xe200; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x4601,0x6e71,0x6d5a,0x7328,0x4aff,0x60b1,0x4ac6,0x4a94,0x4afa,0x406a,0x3299,0x4e9b,0x3236,0x014a,0x34d6,0x34ef,0x34f7,0x36db,0x322b,0x4a8d,0x4ce4,0x6787,0x4d60,0x4d63,0x4d87,0x4d9a,0x4d9d,0x4da4,0x3167,0x3193,0x4db8,0x383f,0x2f4d,0x4cfd,0x406d,0xff70,0x6275];let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({input,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=dispatchBasicDirectToOutputBios(memory,{pc:0x6d4b,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000});
    if(row.input.length===5 && row.input[2]===0xf1){assert.equal(actual.pc,0x014a);assert.equal(memory.read(0xf663),3);assert.deepEqual(Array.from(memory.buffer(0xf7c6,3)),[0x20,0x32,0x20]);}
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`input ${row.input}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM direct statement → output BIOS: ${rows.length} cases matched, registers and 16 KiB RAM; integer addition, numeric text descriptor and BIOS output status`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
