import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';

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
    for(const [start,end] of [[0x4ff4,0x501c],[0x5ea4,0x5ec4]]) for(let address=start;address<=end;address++) if(bus.read(address)!==expected[address]) throw new Error(`Different mapped ROM at $${address.toString(16)}`);
    const results=[];
    for(const entry of [0x6d4b]) for(const input of [[0x97,0xdd,0xef,0x1c,0x34,0x12,0], [0x97,0xdd,0x11,0xef,0x1c,0x34,0x12,0], [0x97,0xdd,0x1a,0xef,0x1c,0x34,0x12,0], [0x97,0xdd,0x2c,0], [0x97,0xdd,0x11,0x2c,0], [0x97,0xdd,0x1a,0x29,0], [0x97,0xdd,0x1b,0xef,0x1c,0x34,0x12,0]]) for(const flags of [0x40,0x41,0x54]) {
      const stack=0xf000;bus.write(0xe100,0);for(let i=0;i<input.length;i++)bus.write(0xe101+i,input[i]);for(const hook of [0xff43,0xff66,0xff6b,0xff93])bus.write(hook,0xc9);bus.write(0xf87c,1);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xff48,0x22);bus.write(0xff49,0xf0);bus.write(0xff4a,0xe2);bus.write(0xff4b,0xc9);bus.write(0xe2f0,0xff);bus.write(0xe2f1,0xff);bus.write(0xf662,1);bus.write(0xffa2,0xc9);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xf6c2,0);bus.write(0xf6c3,0xe2);bus.write(0xf6c4,0);bus.write(0xf6c5,0xe2);bus.write(0xf6c6,16);bus.write(0xf6c7,0xe2);bus.write(0xf000,0x23);bus.write(0xf001,0xc1);for(let i=0;i<24;i++)bus.write(0xe200+i,0xa0+i);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe300; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x4601,0x6275,0x406d,0x4055];let cycles=0;while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error('Routine timeout');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,input,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),b:cpu.eval('B'),c:cpu.eval('C'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const actual=runBasicPrintExecution(memory,{pc:row.entry,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe300,sp:0xf000},{stopAt:[0x4601,0x6275,0x406d,0x4055], onCharacterHook:(mem,state)=>{mem.write(0xe2f0,state.hl&255);mem.write(0xe2f1,state.hl>>>8);}});
    const success=row.input.includes(0x1c) && row.input[2]!==0x1b; assert.equal(actual.pc,success?0x4601:0x4055,'unexpected DEF USR boundary'); assert.notEqual(memory.read(0xe2f0)|(memory.read(0xe2f1)<<8),0xffff,'H_CHRG did not run'); if(success){const number=row.input[2]===0xef?0:row.input[2]-0x11;assert.equal(memory.read(0xf39a+2*number),0x34);assert.equal(memory.read(0xf39b+2*number),0x12);}
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:(row.b<<8)|row.c,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM DEF USR with machine H_CHRG: ${rows.length} cases matched, registers and 16 KiB RAM; success and syntax error paths; machine hook and stack compared; errors stop at $4055`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
