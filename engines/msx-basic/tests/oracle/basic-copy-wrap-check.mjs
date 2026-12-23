import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const implementation = await readFile(new URL('../../src/rom/basic-memory-copy-and-direct-check.mjs', import.meta.url));
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res) => {
  if (req.url === '/wmsx.js') { res.setHeader('content-type','text/javascript'); res.end(engine); }
  else if (req.url === '/copy.mjs') { res.setHeader('content-type','text/javascript'); res.end(implementation); }
  else { res.setHeader('content-type','text/html'); res.end(html); }
});
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const execute = async (fixture, translated) => {
    const page = await browser.newPage();
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, {timeout:30000});
      return await page.evaluate(async ({fixture,translated,romBytes}) => {
        const machine=WMSX.room.machine; machine.userPause(true,false);
        const cpu=machine.eval('cpu'), bus=machine.eval('bus');
        for (let i=0x5189;i<=0x5192;i++) if (bus.read(i)!==romBytes[i-0x5189]) throw new Error('Different mapped ROM');
        for (let i=0x8000;i<0xffff;i++) bus.write(i,(i*13+17)&255);
        // SP in immutable ROM ensures a meaningful return even if writes to
        // FFFF change the expanded-slot register while crossing the boundary.
        const sp=0x5189, target=bus.read(sp)|(bus.read(sp+1)<<8);
        const before=Array.from({length:65536},(_,i)=>bus.read(i));
        let state={pc:fixture.entry,a:0x55,f:fixture.flags,bc:fixture.count,de:fixture.source,hl:fixture.dest,sp};
        if (translated) {
          const {stepBasicCopyAndDirectCheck}=await import('/copy.mjs');
          state=stepBasicCopyAndDirectCheck({read:a=>bus.read(a),write:(a,v)=>bus.write(a,v)},state);
        } else {
          cpu.reset(); cpu.eval(`PC=${fixture.entry}; SP=${sp}; HL=${fixture.dest}; B=${fixture.count>>>8}; C=${fixture.count&255}; DE=${fixture.source}; IX=0x9abc; IY=0xdef0; A=0x55; F=${fixture.flags}; IFF1=0; ackINT=false; T=-1;`);
          let cycles=0;
          while (!(cpu.eval('PC')===target && cpu.eval('T')<=0) && cycles++<12000000) cpu.busClockPulsesZ80(1);
          if (cycles>=12000000) throw new Error(`ROM copy timeout at ${cpu.eval('PC')}`);
          state={pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')};
          if(cpu.eval('IX')!==0x9abc||cpu.eval('IY')!==0xdef0)throw new Error('IX/IY changed');
        }
        const after=Array.from({length:65536},(_,i)=>bus.read(i));
        return {before,after,state,target};
      },{fixture,translated,romBytes:Array.from(rom.subarray(0x5189,0x5193))});
    } finally { await page.close(); }
  };
  const fixtures=[
    {entry:0x5189,count:0,source:0,dest:0,flags:0},
    {entry:0x518e,count:0,source:0xffff,dest:0xffff,flags:0xff},
    {entry:0x5189,count:4,source:0xfffe,dest:0xfffe,flags:0xff},
    {entry:0x5189,count:4,source:0x0000,dest:0xfffe,flags:0},
    {entry:0x5189,count:4,source:0xfffe,dest:0x0000,flags:0},
  ];
  for(const fixture of fixtures){
    const original=await execute(fixture,false), translated=await execute(fixture,true);
    assert.deepEqual(translated.before,original.before,'Initial WebMSX mappings differ');
    assert.deepEqual(translated.state,original.state,`Registers differ for ${JSON.stringify(fixture)}`);
    assert.deepEqual(translated.after,original.after,`Mapped memory differs for ${JSON.stringify(fixture)}`);
  }
  console.log(`ROM copy: ${fixtures.length} cases compared on actual WebMSX memory bus; BC=0 and $FFFF crossing, interrupts disabled`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
