import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicFileIo } from '../../src/rom/basic-file-io.mjs';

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
    for(const [start,end] of [[0x6c2a,0x6c86]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for (const stack of [0xe300, 0xf000, 0xf866]) for (const pointer of [0xe200, 0xe2fc, 0xf000, 0xf860, 0xfffc]) for (const device of [0, 8, 9, 10, 255]) for (const flags of [0, 0xff]) {
      bus.write(stack, 0); bus.write((stack+1)&0xffff, 0xe1);
      bus.write((pointer+4)&0xffff, device);
      bus.write(0xf864, pointer & 255); bus.write(0xf865, pointer >>> 8);
      const returnTarget=bus.read(stack)|(bus.read((stack+1)&0xffff)<<8);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x6c62; SP=${stack}; HL=0x1234; B=0xc1; C=0x23; DE=0x9876; IX=0x9abc; IY=0xdef0; A=0x5a; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===returnTarget && cpu.eval('T')<=0) && cycles++<10000)cpu.busClockPulsesZ80(1);
      if(cycles>=10000)throw new Error(`timeout SP=${stack.toString(16)} pointer=${pointer.toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({stack,pointer,device,flags,returnTarget,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:0x6c62,a:0x5a,f:row.flags,bc:0xc123,hl:0x1234,de:0x9876,sp:row.stack};
    const actual=stepBasicFileIo(memory,input);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`stack ${row.stack}, pointer ${row.pointer}, device ${row.device}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    const actualRam=memory.buffer(0xc000,0x4000);const diffs=[];for(let i=0;i<expected.length;i++)if(actualRam[i]!==expected[i])diffs.push([i+0xc000,actualRam[i],expected[i]]);assert.deepEqual(diffs,[],`RAM mismatch stack=${row.stack.toString(16)} pointer=${row.pointer.toString(16)} device=${row.device} flags=${row.flags}`);
  }
  console.log(`ROM file device classifier $6c62: ${rows.length} cases matched, registers and 16 KiB RAM; file I/O stages`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
