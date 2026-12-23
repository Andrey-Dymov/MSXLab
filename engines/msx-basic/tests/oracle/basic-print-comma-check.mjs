import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicPrintComma } from '../../src/rom/basic-print-comma.mjs';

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
    for(let address=0x4a94;address<=0x4ac5;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for(const mode of [0,1,2]) for(const pos of [0,1,13,14,39,40,238,255]) for(const flags of [0,0x55,0xff]) {
      const stack=0xf000;bus.write(0xff57,0xc9);bus.write(0xf864,0);bus.write(0xf865,0xe2);bus.write(0xe208,pos);bus.write(0xf416,mode===1?1:0);bus.write(0xf415,pos);bus.write(0xf661,pos);bus.write(0xf3b2,39);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x4a94; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe300; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x4af3,0x7328];let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000){
        if(cpu.eval('PC')===0x014a && cpu.eval('T')<=0){const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read(sp+1)<<8);cpu.eval(`PC=${ret}; SP=${sp+2}; A=${mode===2?1:0}; F=${mode===2?0:0x44}; T=-1;`);continue;}cpu.busClockPulsesZ80(1);
      }
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({flags,mode,pos,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    let actual=stepBasicPrintComma(memory,{pc:0x4a94,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe300,sp:0xf000});
    assert.equal(actual.pc,0xff57);actual.pc=memory.read(actual.sp)|(memory.read(actual.sp+1)<<8);actual.sp+=2;actual=stepBasicPrintComma(memory,actual);
    assert.equal(actual.pc,0x014a);actual.pc=memory.read(actual.sp)|(memory.read(actual.sp+1)<<8);actual.sp+=2;actual.a=row.mode===2?1:0;actual.f=row.mode===2?0:0x44;actual=stepBasicPrintComma(memory,actual);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`flags ${row.flags}, mode ${row.mode}, pos ${row.pos}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    for(let i=0;i<0x4000;i++)if(memory.read(0xc000+i)!==expected[i])throw new Error(`RAM ${(0xc000+i).toString(16)} actual ${memory.read(0xc000+i)} expected ${expected[i]} mode ${row.mode} pos ${row.pos}`);
  }
  console.log(`ROM PRINT comma $4a94–$4ac5: ${rows.length} cases matched, registers and 16 KiB RAM; screen/printer/file positions and newline boundary`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
