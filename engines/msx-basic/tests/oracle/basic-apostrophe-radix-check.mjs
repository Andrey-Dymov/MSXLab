import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicApostropheToken } from '../../src/rom/basic-apostrophe-token.mjs';
import { classifyBasicRadixPrefix } from '../../src/rom/basic-radix-prefix.mjs';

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
    for(let address=0x4406;address<=0x441c;address++)if(bus.read(address)!==expected[address])throw new Error('Different apostrophe ROM');
    for(let address=0x44b4;address<=0x44d1;address++)if(bus.read(address)!==expected[address])throw new Error('Different radix ROM');
    const results=[],cases=[];
    for(const token of [0xe6,0x91,0x26,0xff])for(const count of [1,2,315])for(const flags of [0,0x55,0xaa,0xff])cases.push({entry:0x4406,token,count,next:0,flags});
    for(const next of [0,72,104,79,111,88,32,49])for(const flags of [0,0x55,0xaa,0xff])cases.push({entry:0x44b4,token:0x26,count:315,next,flags});
    for(const token of [0,0x91,0xff])for(const flags of [0,0x55,0xaa,0xff])cases.push({entry:0x44b4,token,count:315,next:0,flags});
    for(const {entry,token,count,next,flags} of cases){
      const stack=0xf000;bus.write(0xff48,0xc9);bus.write(0xe100,token);bus.write(0xe101,next);bus.write(0xe102,72);bus.write(0xe103,0);bus.write(0xe200,0xa5);bus.write(0xe201,0xa5);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=${count>>>8}; C=${count&255}; DE=0xe200; IX=0x9abc; IY=0xdef0; A=${token}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=entry===0x4406?[0x44b4,0x4318,0x406f]:[0x42e9,0x44d2];
      let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<10000)cpu.busClockPulsesZ80(1);
      if(cycles>=10000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,token,count,next,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=(row.entry===0x4406?processBasicApostropheToken:classifyBasicRadixPrefix)(memory,{pc:row.entry,a:row.token,f:row.flags,bc:row.count,hl:0xe100,de:0xe200,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, token ${row.token}, next ${row.next}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $4406/$44b4: ${rows.length} cases matched, registers and 16 KiB RAM; apostrophe, radix and overflow branches`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
