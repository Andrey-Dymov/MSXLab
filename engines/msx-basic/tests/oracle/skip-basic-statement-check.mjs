import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { skipBasicStatement } from '../../src/rom/skip-basic-statement.mjs';

const env = process.env;
for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => { if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); } else { res.setHeader('content-type', 'text/html'); res.end(html); } });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: env.MSX_BASIC_CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  const rows = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine; machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (let i=0x485b; i<=0x487a; i++) if (bus.read(i)!==expected[i]) throw new Error('Mapped ROM differs at '+i.toString(16));
    bus.write(0xff48,0xc9);
    const sequences = [[0], [65,58,66,0], [34,58,34,58,0], [0x8b,58,0], [0xff,0x8b,58,0], [32,9,65,58,0], [34,59,58,34,59,0], [0x11,58,0], [0x0f,0x22,58,0]];
    const out = [];
    for (const entry of [0x485b,0x485d,0x4861]) for (const bytes of sequences) for (const bc of [0,0x3b3a]) for (const de of [0x1201,0xff01]) {
      for(let i=0xeff0;i<0xf002;i++)bus.write(i,0);
      for(let i=0xf660;i<0xf680;i++)bus.write(i,0);
      for(let i=0;i<32;i++)bus.write(0xe100+i,bytes[i]??0);
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=0xf000; HL=0xe100; B=${bc>>>8}; C=${bc&255}; DE=${de}; A=0xa5; F=0x55; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(cpu.eval('PC')!==0xc123&&cycles++<30000)cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC')!==0xc123)throw Error(`timeout ${entry.toString(16)} ${bytes}`);
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([0xc000+i,value]);}
      out.push({entry,bytes,bc,de,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),outBc:(cpu.eval('B')<<8)|cpu.eval('C'),outDe:cpu.eval('DE'),sp:cpu.eval('SP'),changes});
    }
    return out;
  }, {expected:Array.from(rom)});
  for(const row of rows) {
    const memory=new Memory(); for(let i=0;i<rom.length;i++) memory.write(i,rom[i]); memory.write(0xff48,0xc9);memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
    row.bytes.forEach((v,i)=>memory.write(0xe100+i,v));
    const before = new Uint8Array(0x4000);for(let i=0;i<before.length;i++)before[i]=memory.read(0xc000+i);
    const result=skipBasicStatement(memory,{a:0xa5,f:0x55,bc:row.bc,de:row.de,hl:0xe100,sp:0xf000},{entry:row.entry});
    assert.deepEqual(result,{a:row.a,f:row.f,hl:row.hl,bc:row.outBc,de:row.outDe,sp:row.sp,pc:0xc123},`$${row.entry.toString(16)} bytes ${row.bytes}`);
    const changes=[];for(let i=0;i<before.length;i++)if(memory.read(0xc000+i)!==before[i])changes.push([0xc000+i,memory.read(0xc000+i)]);
    assert.deepEqual(changes,row.changes,`memory $${row.entry.toString(16)} bytes ${row.bytes}`);
  }
  console.log(`ROM $485B/$485D/$4861: ${rows.length} cases matched registers and RAM`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
