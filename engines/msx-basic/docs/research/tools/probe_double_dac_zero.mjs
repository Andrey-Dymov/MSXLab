import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { MSX_BASIC_ROM_PATH: romPath, MSX_BASIC_WEBMSX_PATH: enginePath, MSX_BASIC_PLAYWRIGHT_PATH: playwrightPath, MSX_BASIC_CHROME_PATH: chromePath, MSX_BASIC_TEST_DISK_PATH: diskPath } = process.env;
if (![romPath, enginePath, playwrightPath, chromePath, diskPath].every(Boolean)) throw new Error('Set ROM, WebMSX, Playwright and Chrome paths');
const rom = await readFile(romPath);
if (rom.length !== 32768 || createHash('sha1').update(rom).digest('hex') !== 'e998f0c441f4f1800ef44e42cd1659150206cf79') throw new Error('Unexpected ROM');
const engine = await readFile(enginePath);
const disk = await readFile(diskPath);
if (createHash('sha256').update(engine).digest('hex') !== 'f24443faf9a55a018785eaf2cf291d74e19284e3785b291a2c0ef29af06b07bd') throw new Error('Unexpected WebMSX');
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SPEED=800;WMSX.PRESETS="DISK";WMSX.DISKA_URL="/disk.dsk";WMSX.BASIC_RUN="STARS.BAS";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res) => { if (req.url === '/wmsx.js') { res.setHeader('content-type','text/javascript'); res.end(engine); } else if (req.url === '/disk.dsk') { res.setHeader('content-type','application/octet-stream'); res.end(disk); } else { res.setHeader('content-type','text/html'); res.end(html); } });
await new Promise(resolve => server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(playwrightPath));
  browser = await chromium.launch({ executablePath: chromePath, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => { const m=window.WMSX?.room?.machine; if(!m?.powerIsOn)return false; const s=String.fromCharCode(...m.eval('vdp').eval('Array.from(vram.slice(0,16384))')); return s.includes('DONE')&&s.includes('Ok'); }, {timeout:60000});
  const results = await page.evaluate(({ expected, flags }) => {
    const machine = WMSX.room.machine; machine.userPause(true,false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (let i=0x268c; i<0x26a0; i++) if (bus.read(i)!==expected[i]) throw new Error(`ROM differs at ${i.toString(16)}`);
    return [0x268c,0x269a].flatMap(entry => flags.map(flag => {
      const sentinel=0xc123, stack=0xeff0, dac=0xf7f6, arg=0xf847;
      const values=[0x41,0x12,0x34,0x56,0x78,0x90,0x12,0x34];
      for(let i=0;i<values.length;i++)bus.write(arg+i,values[i]);
      for(let i=0;i<9;i++)bus.write(dac+i,0);
      bus.write(0xf663,8);bus.write(stack,sentinel&255);bus.write(stack+1,sentinel>>>8);
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xaaaa; B=0x12; C=0x34; DE=0x5678; F=${flag}; IFF1=0; ackINT=false; T=-1;`);
      let clocks=0;while(cpu.eval('PC')!==sentinel && clocks++<10000)cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC')!==sentinel)throw new Error(`Timeout, PC=${cpu.eval('PC').toString(16)}`);
      return {entry,initialF:flag,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),sp:cpu.eval('SP'),dac:Array.from({length:9},(_,i)=>bus.read(dac+i)),arg:Array.from({length:8},(_,i)=>bus.read(arg+i))};
    }));
  }, {expected:Array.from(rom),flags:[0,0x55,0xaa,0xff]});
  for(const result of results){
    const first = result.entry===0x268c ? 0xc1 : 0x41;
    assert.equal(result.a,0x34);assert.equal(result.f,0x02);assert.equal(result.hl,0xf7fe);
    assert.equal(result.bc,0x0034);assert.equal(result.de,0xf84f);assert.equal(result.sp,0xeff2);
    assert.deepEqual(result.dac,[first,0x12,0x34,0x56,0x78,0x90,0x12,0x34,0]);
    assert.deepEqual(result.arg,[first,0x12,0x34,0x56,0x78,0x90,0x12,0x34]);
    console.log(JSON.stringify(result));
  }
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
