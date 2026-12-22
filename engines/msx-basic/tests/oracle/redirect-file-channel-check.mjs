import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { redirectFileChannel } from '../../src/rom/redirect-file-channel.mjs';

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
    for (let i=0;i<13;i++) if (bus.read(0x6aaa+i)!==expected[0x6aaa+i]) throw new Error('Different mapped ROM');
    const results=[];
    for (const channel of [0,1,2,3,4,255]) for (const mode of [0,1,2,3]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123;
      bus.write(stack,sentinel&255);bus.write(stack+1,sentinel>>>8);
      bus.write(0xf85f,3); bus.write(0xf860,0); bus.write(0xf861,0xe0); bus.write(0xf87c,mode===1?255:0);
      for(let i=0;i<4;i++){bus.write(0xe000+2*i,0);bus.write(0xe001+2*i,0xe1);}
      bus.write(0xe100,mode===0?0:1);bus.write(0xe104,mode===2?8:9);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x6aaa; SP=${stack}; HL=0x1234; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${channel}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;
      while (!([sentinel,0x6e7d,0x6e77,0xfe4e,0xfe53].includes(cpu.eval('PC')) && cpu.eval('T') <= 0) && cycles++<10000)cpu.busClockPulsesZ80(1);
      if(cycles>=10000)throw new Error('Routine timeout');
      const changes=[];
      for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({channel,mode,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=redirectFileChannel(memory,{a:row.channel,f:row.flags,hl:0x1234,de:0x5678,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`channel ${row.channel}, mode ${row.mode}, flags ${row.flags}`);
    assert.deepEqual([row.b,row.c,row.ix,row.iy],[0x12,0x34,0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $6aaa: ${rows.length} cases matched, registers and 16 KiB RAM; stopped at error/hook boundaries`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
