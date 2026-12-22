import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { getValueType } from '../../src/rom/value-type.mjs';
import { storeToken } from '../../src/rom/store-token.mjs';

const { MSX_BASIC_ROM_PATH: romPath, MSX_BASIC_WEBMSX_PATH: enginePath, MSX_BASIC_PLAYWRIGHT_PATH: playwrightPath, MSX_BASIC_CHROME_PATH: chromePath } = process.env;
if (!romPath || !enginePath || !playwrightPath || !chromePath) throw new Error('Missing oracle paths');
const rom = await readFile(romPath);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(enginePath);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => { if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); } else { res.setHeader('content-type', 'text/html'); res.end(html); } });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(playwrightPath));
  browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const results = await page.evaluate(({expected}) => {
    const m=WMSX.room.machine; m.userPause(true,false); const cpu=m.eval('cpu'), bus=m.eval('bus');
    for (const address of [0x5583,0x5597]) for (let i=address;i<address+20;i++) if (bus.read(i)!==expected[i]) throw new Error(`ROM mismatch at ${i.toString(16)}`);
    const rows=[];
    for (const address of [0x5597,0x5583]) for (let value=0;value<256;value++) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123; bus.write(stack,sentinel&255);bus.write(stack+1,sentinel>>>8);bus.write(0xf663,value);
      for (const p of [0xeffe,0xefff,0xe0fd,0xe0fe,0xe0ff]) bus.write(p,0);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();
      cpu.eval(`PC=${address}; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${value}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(cpu.eval('PC')!==sentinel&&cycles++<5000)cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC')!==sentinel)throw Error('timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([0xc000+i,value]);}
      rows.push({address,value,flags,a:cpu.eval('A'),f:cpu.eval('F'),b:cpu.eval('B'),c:cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),sp:cpu.eval('SP'),changes});
    }
    return rows;
  }, {expected:Array.from(rom)});
  for(const r of results){
    const mem=new Memory();mem.write(0xf663,r.value);mem.write(0xf000,0x23);mem.write(0xf001,0xc1);
    const actual=r.address===0x5597?getValueType(mem):storeToken(mem,{a:r.value,b:0x12,c:0x34,f:r.flags,hl:0xe100,sp:0xf000});
    assert.equal(actual.a,r.a);
    assert.equal(actual.f, r.f, `flags at $${r.address.toString(16)}, VALTYP/input $${r.value.toString(16)}`);
    assert.deepEqual([r.b,r.c,r.de,r.hl,r.ix,r.iy,r.sp],[0x12,0x34,0x5678,0xe100,0x9abc,0xdef0,0xf002]);
    const changes=[];for(const address of [0xe0fd,0xe0fe,0xe0ff,0xeffe,0xefff]){const value=mem.read(address);if(value)changes.push([address,value]);}
    assert.deepEqual(r.changes,changes);
  }
  console.log(`ROM $5597/$5583: ${results.length} cases matched A and all WebMSX flags, registers, stack and 16 KiB RAM`);
} finally { if(browser)await browser.close();await new Promise(resolve=>server.close(resolve)); }
