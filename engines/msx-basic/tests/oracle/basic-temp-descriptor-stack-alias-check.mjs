import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { makeTemporaryStringDescriptor } from '../../src/rom/temporary-string-descriptor.mjs';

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
    for (let i=0x662a; i<=0x6634; i++) if (bus.read(i)!==expected[i]) throw new Error('Different mapped ROM');
    const results=[];
    for (const sp of [0xf000,0xf697,0xf698,0xf699,0xf69a,0xf69b,0xf69c,0xf69d])
    for (const length of [0,0x55,0xff]) for (const de of [0,0x1234,0xffff]) for (const flags of [0,0xff]) {
      for(let i=0xf690;i<=0xf6a0;i++) bus.write(i, (i*37+9)&255);
      bus.write(sp,0x23);bus.write((sp+1)&0xffff,0xc1);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x662a; SP=${sp}; HL=0xe100; B=0x12; C=0x34; DE=${de}; IX=0x9abc; IY=0xdef0; A=${length}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('SP')===((sp+2)&0xffff)&&cpu.eval('T')<=0)&&cycles++<5000)cpu.busClockPulsesZ80(1);
      if(cycles>=5000)throw new Error(`Routine timeout SP ${sp.toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({sp,length,de,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),deAfter:cpu.eval('DE'),spAfter:cpu.eval('SP'),pc:cpu.eval('PC'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=makeTemporaryStringDescriptor(memory,{a:row.length,de:row.de,sp:row.sp,f:row.flags});
    assert.deepEqual(actual,{a:row.a,de:row.deAfter,hl:row.hl,sp:row.spAfter,pc:row.pc,f:row.f},`SP=${row.sp.toString(16)} A=${row.length} DE=${row.de}`);
    assert.deepEqual([row.bc,row.ix,row.iy],[0x1234,0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM temporary descriptor $662A: ${rows.length} cases compared; stack and DSCTMP aliases, registers and RAM; IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
