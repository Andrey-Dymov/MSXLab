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
    for(const [start,end] of [[0x4279,0x42b1],[0x53e2,0x541b]])for(let address=start;address<=end;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    const ranges=['1-1','255-256','32767-65529','65529-','-1','0-65529','65529-1','65530-65535','-','65535','256-255','65535-65535'];
    for (const lines of [[1,255,256,32767,65529],[10,20,300]]) for(const input of ranges.map(text=>Array.from(text,c=>c==='-'?0xf2:c.charCodeAt(0)))) for(const flags of [0,1]) {
      const stack=0xf000,base=0xe000;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xf676,0);bus.write(0xf677,0xe0);bus.write(0xff48,0xc9);bus.write(0xf6a9,0);bus.write(0xff16,0xc9);bus.write(0xff9d,0xc9);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe5);
      for(let i=0;i<lines.length;i++){const addr=base+i*6,next=addr+6;bus.write(addr,next&255);bus.write(addr+1,next>>>8);bus.write(addr+2,lines[i]&255);bus.write(addr+3,lines[i]>>>8);bus.write(addr+4,0x80);bus.write(addr+5,0);}
      bus.write(base+lines.length*6,0);bus.write(base+lines.length*6+1,0);const end=base+lines.length*6+2;for(const ptr of [0xf6c2,0xf6c4,0xf6c6]){bus.write(ptr,end&255);bus.write(ptr+1,end>>8);}for(let i=0;i<input.length;i++)bus.write(0xe100+i,input[i]);bus.write(0xe100+input.length,0);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x53e2; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=${input[0]??0}; F=${input.length?flags:(flags|0x40)}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;const emitted=[];while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if([0x629a,0x475a,0x4055].includes(pc))break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)emitted.push(cpu.eval('A'));const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}}cpu.busClockPulsesZ80(1);}
      if(cycles>=1000000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({lines,input,flags,emitted,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  assert.ok(rows.some(row=>row.pc===0x629a), "no successful deletion");
  assert.ok(rows.some(row=>row.pc===0x475a), "no invalid range");
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    let actual=continueBasicExpression(memory,{pc:0x53e2,a:row.input[0]??0,f:row.input.length?row.flags:(row.flags|0x40),bc:0x1234,hl:0xe100,de:0x5678,sp:0xf000},{stopAt:[0x629a,0x475a,0x4055]});
    const emitted=[];for(let i=0;i<1000&&[0x0018,0x014a].includes(actual.pc);i++){if(actual.pc===0x0018)emitted.push(actual.a);else{actual.a=0;actual.f=0x44;}actual.pc=memory.read(actual.sp)|(memory.read(actual.sp+1)<<8);actual.sp=(actual.sp+2)&65535;actual=continueBasicExpression(memory,actual,{stopAt:[0x629a,0x475a,0x4055]});}assert.deepEqual(emitted,row.emitted);
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`lines ${row.lines}, input ${row.input}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM DELETE edge ranges through relinking: ${rows.length} cases matched, registers and 16 KiB RAM; message output, range validation, compaction and relinking; BIOS OUTDO/ISFLIO stubbed, error handlers not executed`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
