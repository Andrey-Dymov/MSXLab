import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { copyStringLoop } from '../../src/rom/string-copy-loop.mjs';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
assert.deepEqual([...rom.subarray(0x69db, 0x69e4)], [0x1a,0x77,0x13,0x23,0x0d,0xc8,0x10,0xf8,0xc9]);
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
    for (let i=0;i<32;i++) if (bus.read(0x69db+i)!==expected[0x69db+i]) throw new Error('Different mapped ROM');
    const results=[];
    for (const [b,c] of [[1,1],[5,2],[3,9],[0,0],[0,3],[3,0],[128,128]]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123;
      bus.write(stack,sentinel&255);bus.write(stack+1,sentinel>>>8);
      for(let i=0;i<256;i++){bus.write(0xe100+i,(i*17+3)&255);bus.write(0xe300+i,0xaa);}
      const before = new Uint8Array(0x4000);
      for(let i=0;i<before.length;i++)before[i]=bus.read(0xc000+i);
      cpu.reset();
      cpu.eval(`PC=0x69db; SP=${stack}; HL=0xe300; B=${b}; C=${c}; DE=0xe100; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;
      while(cpu.eval('PC')!==sentinel && cycles++<30000)cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC')!==sentinel)throw new Error('Routine timeout');
      const changes=[];
      for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({b,c,flags,a:cpu.eval('A'),bf:cpu.eval('B'),cf:cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),f:cpu.eval('F'),sp:cpu.eval('SP'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),changes});
    }
    return results;
  }, {expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();
    for(let i=0;i<256;i++){memory.write(0xe100+i,(i*17+3)&255);memory.write(0xe300+i,0xaa);}
    const actual=copyStringLoop(memory,{b:row.b,c:row.c,de:0xe100,hl:0xe300,f:row.flags});
    assert.deepEqual(actual,{a:row.a,b:row.bf,c:row.cf,de:row.de,hl:row.hl,f:row.f});
    assert.deepEqual([row.sp,row.ix,row.iy],[0xf002,0x9abc,0xdef0]);
    const expected=[];for(let i=0;i<256;i++){const value=memory.read(0xe300+i);if(value!==0xaa)expected.push({address:0xe300+i,value});}
    assert.deepEqual(row.changes,expected);
  }
  console.log(`ROM $69db: ${rows.length} B/C/F cases matched registers and RAM`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
