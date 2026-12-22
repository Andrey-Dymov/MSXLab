import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { getBasicCharacter } from '../../src/rom/get-basic-character.mjs';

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
  const samples = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine; machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (let i=0x4666; i<=0x46e7; i++) if (bus.read(i)!==expected[i]) throw new Error('Mapped ROM differs at '+i.toString(16));
    bus.write(0xff48, 0xc9); // Install the default return-only H_CHRG hook for this isolated probe.
    if (bus.read(0xff48) !== 0xc9) throw new Error('Cannot install H_CHRG hook');
    const rows = [];
    for (const address of [0x4666, 0x466a]) for (let value=0;value<256;value++) for (const flags of [0,0x55,0xaa,0xff]) {
      const stack=0xf000,sentinel=0xc123,hl=address===0x4666?0xe0ff:0xe100;
      for(let i=0xeff0;i<0xf000;i++)bus.write(i,0);
      for(let i=0xf660;i<0xf680;i++)bus.write(i,0);
      bus.write(stack,sentinel&255);bus.write(stack+1,sentinel>>>8);
      bus.write(0xf666,0x80);bus.write(0xf667,0xe1);bus.write(0xf668,0x42);
      bus.write(0xe100,value);
      for(let i=1;i<12;i++)bus.write(0xe100+i, i===1?0x41:(i*17)&255);
      bus.write(0xe180,0x41);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${address}; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(cpu.eval('PC')!==sentinel&&cycles++<10000)cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC')!==sentinel)throw Error(`timeout ${address.toString(16)} ${value.toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){const valueAfter=bus.read(0xc000+i);if(valueAfter!==before[i])changes.push([0xc000+i,valueAfter]);}
      rows.push({address,value,flags,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),sp:cpu.eval('SP'),changes});
    }
    return rows;
  }, {expected:Array.from(rom)});
  for(const sample of samples) {
    const memory=new Memory();
    memory.write(0xff48,0xc9);memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
    memory.write(0xf666,0x80);memory.write(0xf667,0xe1);memory.write(0xf668,0x42);
    memory.write(0xe100,sample.value);for(let i=1;i<12;i++)memory.write(0xe100+i,i===1?0x41:(i*17)&255);memory.write(0xe180,0x41);
    const before=new Map();for(let i=0xeff0;i<0xf000;i++)before.set(i,memory.read(i));for(let i=0xf660;i<0xf680;i++)before.set(i,memory.read(i));
    const result=getBasicCharacter(memory,{a:0xa5,f:sample.flags,hl:sample.address===0x4666?0xe0ff:0xe100,bc:0x1234,de:0x5678,sp:0xf000},{advance:sample.address===0x4666});
    assert.deepEqual(result,{a:sample.a,f:sample.f,hl:sample.hl,bc:sample.bc,de:sample.de,sp:sample.sp,pc:0xc123},`input $${sample.value.toString(16)} at $${sample.address.toString(16)}`);
    assert.deepEqual([sample.ix,sample.iy],[0x9abc,0xdef0]);
    const changes=[...before].filter(([address,value])=>memory.read(address)!==value).map(([address])=>[address,memory.read(address)]);
    assert.deepEqual(changes,sample.changes,`memory input $${sample.value.toString(16)} at $${sample.address.toString(16)}`);
  }
  console.log(`ROM $4666/$466A: ${samples.length} cases matched A/F/HL/BC/DE, stack and 16 KiB RAM`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
