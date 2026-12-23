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
    const machine = WMSX.room.machine; machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (let address=0x49e5; address<=0x4a23; address++) if(bus.read(address)!==expected[address]) throw new Error('Different mapped ROM');
    const results=[];
    for (const condition of [[0x11],[0x12],[0x12,0xf2,0x12],[0x13,0xf2,0x12]]) for (const explicitLet of [false,true]) for (const flags of [0,0x40]) {
      const entry=0x49e5, value=condition[0], active=0, stack=0xf000;
      bus.write(stack,0x01);bus.write(stack+1,0x46);
      for(const hook of [0xff43,0xff48,0xff66,0xff6b,0xff70,0xffa2])bus.write(hook,0xc9);
      bus.write(0xf87c,1);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);
      bus.write(0xf6c2,0);bus.write(0xf6c3,0xe2);bus.write(0xf6c4,0);bus.write(0xf6c5,0xe2);
      bus.write(0xf6c6,16);bus.write(0xf6c7,0xe2);
      for(let i=0;i<24;i++)bus.write(0xe200+i,0xa0+i);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);
      const expression=[...condition,0xda,...(explicitLet?[0x88]:[]),0x41,0x25,0xef,0x12,0x3a,0xa1,...(explicitLet?[0x88]:[]),0x41,0x25,0xef,0x13,0];
      bus.write(0xe100,0);for(let i=0;i<expression.length;i++)bus.write(0xe101+i,expression[i]);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset(); cpu.eval(`PC=${entry}; SP=${stack}; HL=0xe101; B=0x43; C=0x21; DE=${(active<<8)|value}; A=${value}; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=1; ackINT=false; T=-1;`);
      const stops=[0x4601,0x6275,0x406f,0x4055];
      let cycles=0; while(!(stops.includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000) cpu.busClockPulsesZ80(1);
      if(cycles>=100000) throw new Error(`timeout ${entry.toString(16)} pc=${cpu.eval('PC').toString(16)}`);
      const changes=[]; for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i); if(value!==before[i])changes.push({address:0xc000+i,value});}
      results.push({entry,value,condition,explicitLet,expression,flags,active,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:row.entry,a:row.value,f:row.flags,bc:0x4321,hl:0xe101,de:(row.active<<8)|row.value,sp:0xf000};
    const actual=continueBasicExpression(memory,input,{stopAt:[0x4601,0x6275,0x406f,0x4055]});
    assert.equal(actual.pc,0x4601,`IF assignment did not finish, condition=${row.value}`);
    assert.equal(memory.read(0xe203)|(memory.read(0xe204)<<8),(row.condition[0]===0x11 || (row.condition[1]===0xf2 && row.condition[0]===row.condition[2]))?2:1,'selected assignment result');
    assert.deepEqual(actual,{a:row.a,f:row.f,bc:row.bc,hl:row.hl,de:row.de,sp:row.sp,pc:row.pc},`entry ${row.entry.toString(16)}, value ${row.value}, active ${row.active}, flags ${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const change of row.changes)expected[change.address-0xc000]=change.value;
    const actualRam=memory.buffer(0xc000,0x4000);const diffs=[];for(let i=0;i<expected.length;i++)if(actualRam[i]!==expected[i])diffs.push([i+0xc000,actualRam[i],expected[i]]);assert.deepEqual(diffs,[],`RAM mismatch entry=${row.entry.toString(16)} value=${row.value} flags=${row.flags}`);
  }
  console.log(`ROM BASIC IF THEN/ELSE assignment flow: ${rows.length} cases matched, registers and 16 KiB RAM; tokenized IF with integer assignment, default hooks; stops at next-statement boundary`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
