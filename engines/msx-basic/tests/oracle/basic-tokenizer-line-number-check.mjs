import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicTokenizerLineNumber } from '../../src/rom/basic-tokenizer-line-number.mjs';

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
    for(let address=0x441d;address<=0x4456;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[],cases=[];
    for(const text of ['.','0','1','9','100 X','65536X','A','+','9   X'])for(const mode of [0,1,255])for(const count of [1,2,315])for(const flags of [0,0x55,0xaa,0xff])cases.push({entry:0x441d,text,mode,count,flags});
    for(const entry of [0x4449,0x444b,0x4450])for(const count of [1,2,315])for(const flags of [0,0x55,0xaa,0xff])cases.push({entry,text:'',mode:0,count,flags});
    for (const {entry,text,mode,count,flags} of cases) {
      const stack=0xf000;bus.write(0xff48,0xc9);for(let i=0;i<text.length;i++)bus.write(0xe100+i,text.charCodeAt(i));bus.write(0xe100+text.length,0);bus.write(0xf665,mode);
      let hl=0xe100,de=0x5678,bc=0x1234,a=0x55;
      if(entry===0x441d){bus.write(stack,count&255);bus.write(stack+1,count>>>8);bus.write(stack+2,0);bus.write(stack+3,0xe2);}
      else if(entry===0x4449){bus.write(stack,0);bus.write(stack+1,0xe2);hl=0xe105;de=0x1234;bc=count;}
      else {bus.write(stack,5);bus.write(stack+1,0xe1);hl=0x1234;de=0xe200;bc=count;}
      for(let i=0;i<8;i++)bus.write(0xe200+i,0xa5);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=${hl}; B=${bc>>>8}; C=${bc&255}; DE=${de}; IX=0x9abc; IY=0xdef0; A=${a}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x42e9,0x4457,0x44a2,0x42c2,0x406f];let cycles=0;
      while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,text,mode,count,flags,inputHL:hl,inputDE:de,inputBC:bc,inputA:a,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=processBasicTokenizerLineNumber(memory,{pc:row.entry,a:row.inputA,f:row.flags,bc:row.inputBC,hl:row.inputHL,de:row.inputDE,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, text ${row.text}, mode ${row.mode}, count ${row.count}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $441d–$4456: ${rows.length} cases matched, registers and 16 KiB RAM; number modes, line-number encoding, buffer overflow`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
