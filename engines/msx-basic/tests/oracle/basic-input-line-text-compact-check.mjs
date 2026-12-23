import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicInputLine } from '../../src/rom/basic-input-line-flow.mjs';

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
    for(let address=0x4173;address<=0x41b3;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const text of ['10PRINT 1+1','20END','10 REM TEXT','20 PRINT "HELLO"','30 A=5','40 PRINT A']) for(const existing of [false,true]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);for(const address of [0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c])bus.write(address,0xc9);
      bus.write(0xe0ff,0);for(let i=0;i<text.length;i++)bus.write(0xe100+i,text.charCodeAt(i));bus.write(0xe100+text.length,0);bus.write(0xf6aa,0);bus.write(0xf6a9,0);bus.write(0xf6af,0xa5);bus.write(0xf6b0,0xa5);bus.write(0xf415,0);bus.write(0xf87c,1);bus.write(0xf85f,0);bus.write(0xf674,0);bus.write(0xf675,0xee);bus.write(0xf676,0);bus.write(0xf677,0xe2);
      let end=0xe200;if(existing){for(const n of [10,20]){const next=end+8;bus.write(end,next&255);bus.write(end+1,next>>>8);bus.write(end+2,n);bus.write(end+3,0);bus.write(end+4,0x91);bus.write(end+5,0x12);bus.write(end+6,0x13);bus.write(end+7,0);end=next;}}bus.write(end,0);bus.write(end+1,0);end+=2;bus.write(0xf6c2,end&255);bus.write(0xf6c3,end>>>8);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x4173; SP=${stack}; HL=0xe0ff; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x4134,0x6d48,0x481c,0x4055,0x33ce,0x33d1,0x3377,0x334f,0x3362,0x3370,0x3371,0x3322,0x2e86,0x3347,0x2fa2,0x4067,0x406f,0x6275,0x54f7,0xfe4e,0xfe62,0x6f8f,0x6e7d,0x00a5];
      let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<1000000)cpu.busClockPulsesZ80(1);
      if(cycles>=1000000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({text,existing,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=processBasicInputLine(memory,{pc:0x4173,a:0x55,f:row.flags,bc:0x1234,hl:0xe0ff,de:0x5678,sp:0xf000});
    assert.ok([0x4134,0x6d48,0x481c].includes(row.pc),`Incomplete input path: ${row.text}, existing ${row.existing}, pc ${row.pc.toString(16)}`);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`text ${row.text}, existing ${row.existing}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM compact and text input → main loop/direct: ${rows.length} cases matched, registers and 16 KiB RAM; numbered line insertion and replacement; keyboard BIOS and file inputs excluded`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
