import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { beginBasicMessageOutput } from '../../src/rom/basic-message-output.mjs';
import { stepBasicStringOutput } from '../../src/rom/basic-string-output.mjs';
import { resetBasicOutputPosition } from '../../src/rom/reset-basic-output-position.mjs';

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
    for(let address=0x6678;address<=0x667a;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    const samples=[[0],[13,0],[65,13,66,0],[65,13,66,13,0]];
    for (const entry of [0x6678]) for (const text of samples) for (const mode of [0,1,2]) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xff48,0xc9);bus.write(0xff9d,0xc9);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf416,mode===1?1:0);bus.write(0xf415,7);bus.write(0xf661,8);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);for(let i=0;i<text.length;i++)bus.write(0xe100+i,text[i]);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=0x21; C=0x34; DE=0x2356; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;const emitted=[];
      while(cycles++<1000000){
        if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0xc123||pc===0x406f)break;
          if(pc===0x0018||pc===0x014a){if(pc===0x0018)emitted.push(cpu.eval('A'));const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);if(pc===0x014a)cpu.eval(`A=${mode===2?1:0}; F=${mode===2?0:0x44};`);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);continue;}}
        cpu.busClockPulsesZ80(1);
      }
      if(cycles>=1000000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,text,mode,flags,before,changes,emitted,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    let actual=beginBasicMessageOutput(memory,{pc:row.entry,a:0x55,f:row.flags,bc:0x2134,hl:0xe100,de:0x2356,sp:0xf000});
    const emitted=[];while(actual.pc===0x18){emitted.push(actual.a);actual.pc=memory.read(actual.sp)|(memory.read((actual.sp+1)&65535)<<8);actual.sp=(actual.sp+2)&65535;actual=stepBasicStringOutput(memory,actual);
      if(actual.pc===0x7331){actual=resetBasicOutputPosition(memory,actual);assert.equal(actual.pc,0x014a);actual.a=row.mode===2?1:0;actual.f=row.mode===2?0:0x44;actual.pc=memory.read(actual.sp)|(memory.read((actual.sp+1)&65535)<<8);actual.sp=(actual.sp+2)&65535;actual=resetBasicOutputPosition(memory,actual);actual=stepBasicStringOutput(memory,actual);}}

    assert.deepEqual(emitted,row.emitted,'output bytes mismatch');
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry}, text ${row.text.slice(0,6)}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM $6678 → output with CR: ${rows.length} cases matched, registers and 16 KiB RAM; OUTDO and ISFLIO mocked; stopped at return or error`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
