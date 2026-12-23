import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { fillChannel } from '../../src/rom/channel-fill.mjs';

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
    for(let address=0x6cf5;address<=0x6cff;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const address of [0x6cf5,0x6cf6]) for (const b of [0,1,2,127,255]) for (const hl of [0xc100,0xd010,0xf100,0xfec0]) for (const a of [0,0x5a,0xff]) for (const flags of [0,0xff]) {
      const stack=0xe000, target=0xe123;
      bus.write(stack,target&255);bus.write(stack+1,target>>>8);
      const before=Uint8Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${address}; SP=${stack}; HL=${hl}; B=${b}; C=0x23; DE=0x9876; IX=0x9abc; IY=0xdef0; A=${a}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===target && cpu.eval('T')<=0) && cycles++<40000)cpu.busClockPulsesZ80(1);
      if(cycles>=40000)throw new Error(`timeout ${address.toString(16)} B=${b} HL=${hl.toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([i,value]);}
      results.push({address,b,hl,a,flags,before:btoa(String.fromCharCode(...before)),changes, outA:cpu.eval('A'),outF:cpu.eval('F'),outHL:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),outB:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();const before=Buffer.from(row.before,'base64');memory.buffer(0xc000,0x4000).set(before);
    const actual=fillChannel(memory,{a:row.a,b:row.b,hl:row.hl,f:row.flags},row.address===0x6cf5);
    assert.deepEqual(actual,{a:row.outA,b:row.outB,hl:row.outHL,f:row.outF},JSON.stringify({address:row.address,b:row.b,hl:row.hl,a:row.a,flags:row.flags}));
    assert.deepEqual([row.c,row.de,row.sp,row.ix,row.iy],[0x23,0x9876,0xe002,0x9abc,0xdef0]);
    const expected=Uint8Array.from(before);for(const [offset,value] of row.changes)expected[offset]=value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,`RAM mismatch ${JSON.stringify({address:row.address,b:row.b,hl:row.hl})}`);
  }
  console.log(`ROM $6cf5/$6cf6: ${rows.length} cases matched, including B=0, varied B/HL, registers and 16 KiB RAM; writable RAM only`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
