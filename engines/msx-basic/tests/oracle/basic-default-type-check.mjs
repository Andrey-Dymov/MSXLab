import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicDefaultType } from '../../src/rom/basic-default-type.mjs';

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
    for(let i=0x4718;i<=0x475e;i++) if(bus.read(i)!==expected[i]) throw new Error('Different mapped ROM');
    const results=[];
    for (const entry of [0x4718,0x471b,0x471e,0x4721,0x4723,0x4726,0x4730,0x4735,0x4738,0x473d,0x4753,0x4755,0x4756,0x4759,0x475a])
    for(const value of [0,3,25,65,0xf2,255]) for(const flags of [0,1,0x80]) {
      const stack=0xf000, text=0xe200;
      bus.write(stack,0x55);bus.write(stack+1,0x40);bus.write(stack+2,0x34);bus.write(stack+3,0xc1);
      bus.write(text,value===3?44:0);for(let i=0;i<256;i++)bus.write(0xf6ca+i,(i*7)&255);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      const bc=((value%27)<<8)|((value*3)%27), de=0xa503;
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=${text}; B=${bc>>>8}; C=${bc&255}; DE=${de}; IX=0x9abc; IY=0xdef0; A=${value}; F=${flags}; IFF1=1; ackINT=false; T=-1;`);
      const stops=[0x64a7,0x0010,0x4055,0x520f,0x406f,0xc134,0x473d,0x4753,0x4756,0x4759].filter(x=>x!==entry);
      let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`timeout ${entry.toString(16)} ${value} ${flags} PC=${cpu.eval('PC').toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const v=bus.read(0xc000+i);if(v!==before[i])changes.push({address:0xc000+i,value:v});}
      results.push({entry,value,bc,de,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),outde:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value,f:row.flags,bc:row.bc,hl:0xe200,de:row.de,sp:0xf000};
    const actual=stepBasicDefaultType(memory,input);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.outde,sp:row.sp,pc:row.pc},`entry ${row.entry.toString(16)}, value ${row.value}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,`RAM mismatch entry=${row.entry.toString(16)} value=${row.value} flags=${row.flags}`);
  }
  console.log(`ROM BASIC DEF type and word range $4718–$475e: ${rows.length} cases matched, registers and 16 KiB RAM; calls to character scanning, letter validation and expression evaluation remain boundaries`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
