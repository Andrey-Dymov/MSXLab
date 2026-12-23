import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { prepareAndFinishBasicProgramLine } from '../../src/rom/basic-program-line-flow.mjs';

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
    for(let address=0x41b4;address<=0x41dd;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const byte of [0,0x20,0x41,0x80]) for(const auto of [0,1]) for(const line of [1,10,20,65529,65535]) for(const increment of [0,10]) for(const pointers of [0,1]) for(const nlonly of [0,1,128]) {
      const stack=0xf000,hl=0xe100;for(let i=0;i<5;i++)bus.write(0xf41f+i,[0x91,0x12,0x13,0x80,0][i]);for(const hook of [0xff16,0xff1b,0xfecb,0xfed0,0xfed5])bus.write(hook,0xc9);bus.write(0xfeda,0xc9);bus.write(0xff5c,0xc9);bus.write(0xf415,byte===0x80?1:0);bus.write(0xf87c,nlonly);bus.write(0xf85f,0);bus.write(0xf860,0);bus.write(0xf861,0xe4);bus.write(0xe400,0x10);bus.write(0xe401,0xe4);bus.write(0xe410,0);bus.write(0xf674,0);bus.write(0xf675,0xee);bus.write(0xf6a9,pointers);bus.write(0xf6c2,0x1a);bus.write(0xf6c3,0xe2);bus.write(0xf676,0);bus.write(0xf677,0xe2);for(let i=0;i<3;i++){const addr=0xe200+i*8,next=addr+8;bus.write(addr,next&255);bus.write(addr+1,next>>>8);bus.write(addr+2,[10,20,255][i]);bus.write(addr+3,0);bus.write(addr+4,0x91);bus.write(addr+5,0x12);bus.write(addr+6,0x13);bus.write(addr+7,0);}bus.write(0xe218,0);bus.write(0xe219,0);bus.write(0xff48,0xc9);bus.write(hl+1,byte);bus.write(0xf6aa,auto);bus.write(0xf6ad,increment&255);bus.write(0xf6ae,increment>>>8);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x41b4; SP=${stack}; HL=${hl}; B=0; C=9; DE=${line}; IX=0x9abc; IY=0xdef0; A=0x55; F=0x55; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!([0x481c,0x54f7,0x6275,0x4134,0x00a5,0xfe4e,0xfe62,0x6f8f,0x6e7d].includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({byte,auto,line,increment,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=prepareAndFinishBasicProgramLine(memory,{pc:0x41b4,a:0x55,f:0x55,bc:9,hl:0xe100,de:row.line,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`byte ${row.byte}, auto ${row.auto}, line ${row.line}, increment ${row.increment}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $41b4 → main loop: ${rows.length} cases matched, registers and 16 KiB RAM; line edits, initialization, stack reset and printer boundary`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
