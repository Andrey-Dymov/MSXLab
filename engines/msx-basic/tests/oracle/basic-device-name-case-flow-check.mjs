import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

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
    for(const [start,end] of [[0x6f15,0x6f75]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for(const text of ['CAS:','cAs:abc','lpT:FILE','lPt:','crT:Hi','gRp:X','CAS:file','lpt:abc','crt:','grp:']) for(const flags of [0,0x55,0xaa,0xff]) {
      const entry=0x6f15,value=0,state=0,stack=0xf000;bus.write(stack,0x45);bus.write(stack+1,0xc3);for(const h of [0xfeb2,0xfeb7,0xfebc])bus.write(h,0xc9);for(let i=0;i<text.length;i++)bus.write(0xe200+i,text.charCodeAt(i));
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe200; B=${value>>>8}; C=0x34; DE=${text.length}; IX=0x9abc; IY=0xdef0; A=${value&255}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0xc345,0x6e6b,0x55f8].filter(x=>x!==entry);let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,state,flags,text,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value&255,f:row.flags,bc:(row.value&0xff00)|0x34,hl:0xe200,de:row.text.length,sp:0xf000};
    const actual=continueBasicExpression(memory,input,{stopAt:[0xc345,0x6e6b,0x55f8]});
    const expectedCode=row.text.toUpperCase().startsWith('CAS:')?0xff:row.text.toUpperCase().startsWith('LPT:')?0xfe:row.text.toUpperCase().startsWith('CRT:')?0xfd:row.text.toUpperCase().startsWith('GRP:')?0xfc:0xff;
    if(row.text==='XYZ:FILE')assert.equal(row.pc,0x55f8,'external device not reached');
    else if(row.text==='1BAD')assert.equal(row.pc,0x6e6b,'invalid filename not rejected');
    else {assert.equal(row.pc,0xc345,'device parser did not return');assert.equal(actual.a,expectedCode,'wrong device');}
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, value ${row.value}, state ${row.state}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    const actualRam=memory.buffer(0xc000,0x4000);const diffs=[];for(let i=0;i<expected.length;i++)if(actualRam[i]!==expected[i])diffs.push([i+0xc000,actualRam[i],expected[i]]);assert.deepEqual(diffs,[],`RAM mismatch entry=${row.entry.toString(16)} value=${row.value} flags=${row.flags}`);
  }
  console.log(`ROM device parser $6f15–$6f75: ${rows.length} cases matched, registers and 16 KiB RAM; internal device names with mixed case and empty payload`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
