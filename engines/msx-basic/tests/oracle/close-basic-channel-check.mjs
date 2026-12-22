import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { closeBasicChannel } from '../../src/rom/close-basic-channel.mjs';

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
    for(let address=0x6b24;address<=0x6b5a;address++)if(bus.read(address)!==expected[address])throw new Error('Different close routine ROM');
    for(let address=0x6d7b;address<=0x6d82;address++)if(bus.read(address)!==expected[address])throw new Error('Different zero-channel ROM');
    const results=[];
    for (const entry of [0x6b24,0x6d7b]) for (const channel of [0,1,4]) for (const mode of [0,1,2,3]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xf85f,3);bus.write(0xf860,0);bus.write(0xf861,0xe0);bus.write(0xf87c,mode===3?1:0);
      for(let i=0;i<4;i++){bus.write(0xe000+2*i,0);bus.write(0xe001+2*i,0xe1);}
      bus.write(0xe100,mode===0?0:1);bus.write(0xe104,mode===2?8:9);bus.write(0xe107,0xa5);bus.write(0xf864,0x55);bus.write(0xf865,0x66);bus.write(0xf6a7,0x34);bus.write(0xf6a8,0x12);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe300; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${channel}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!([sentinel,0x6f8f,0xfe4e,0xfe62,0x6e7d].includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,channel,mode,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=closeBasicChannel(memory,{pc:row.entry,a:row.channel,f:row.flags,bc:0x1234,hl:0xe300,de:0x5678,sp:0xf000});
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, channel ${row.channel}, mode ${row.mode}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $6d7b/$6b24: ${rows.length} cases matched, registers and 16 KiB RAM; stopped at device call, error or return`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
