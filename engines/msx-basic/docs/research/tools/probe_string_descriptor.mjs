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
  const results = await page.evaluate(({ expected, cases }) => {
    const machine = WMSX.room.machine; machine.userPause(true,false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (let i=0x2ee1; i<=0x2ee7; i++) if (bus.read(i)!==expected[i]) throw new Error(`ROM differs at ${i.toString(16)}`);
    return cases.map(({length, address, flag}) => {
      const sentinel=0xc123, stack=0xeff0, descriptor=0xe000;
      bus.write(descriptor,length); bus.write(descriptor+1,address&255); bus.write(descriptor+2,address>>>8);
      bus.write(stack,sentinel&255); bus.write(stack+1,sentinel>>>8);
      cpu.reset(); cpu.eval(`PC=0x2ee1; SP=${stack}; HL=${descriptor}; A=0x5a; B=0x12; C=0x34; DE=0x5678; F=${flag}; IFF1=0; ackINT=false; T=-1;`);
      let clocks=0; while(cpu.eval('PC')!==sentinel && clocks++<10000)cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC')!==sentinel)throw new Error('Timeout');
      return {length,address,flag,a:cpu.eval('A'),f:cpu.eval('F'),hl:cpu.eval('HL'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),sp:cpu.eval('SP')};
    });
  }, {expected:Array.from(rom),cases:[{length:0,address:0x1234,flag:0},{length:1,address:0xffff,flag:0x55},{length:255,address:0x0000,flag:0xaa},{length:127,address:0xabcd,flag:0xff}]});
  for(const result of results){
    assert.equal(result.a,0x5a);assert.equal(result.f,result.flag);assert.equal(result.hl,0xe003);
    assert.equal(result.bc,result.address);assert.equal(result.de,(result.length<<8)|0x78);assert.equal(result.sp,0xeff2);
    console.log(JSON.stringify(result));
  }
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
