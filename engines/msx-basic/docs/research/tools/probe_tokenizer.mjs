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
  const results = await page.evaluate(({ expected, inputs }) => {
    const machine = WMSX.room.machine; machine.userPause(true,false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for (let i=0x42b2; i<0x42d9; i++) if (bus.read(i)!==expected[i]) throw new Error(`ROM differs at ${i.toString(16)}`);
    return inputs.map(input => {
      const address=0xe100, sentinel=0xc123, stack=0xeff0;
      for (let i=0; i<input.length; i++) bus.write(address+i,input.charCodeAt(i));
      bus.write(address+input.length,0);
      for (const hook of [0xff20,0xff25,0xff2a,0xff2f]) bus.write(hook,0xc9);
      bus.write(stack,sentinel&255);bus.write(stack+1,sentinel>>>8);
      cpu.reset();cpu.eval(`PC=0x42b2; SP=${stack}; HL=${address}; IFF1=0; ackINT=false; T=-1;`);
      let clocks=0;while(cpu.eval('PC')!==sentinel && clocks++<2000000)cpu.busClockPulsesZ80(1);
      if(cpu.eval('PC')!==sentinel)throw new Error(`Timeout: ${input}, PC=${cpu.eval('PC').toString(16)}`);
      const length=cpu.eval('DE')-0xf41f-2;
      if(length<0 || length>315)throw new Error(`Unexpected KBUF length: ${length}`);
      const bytes=Array.from({length},(_,i)=>bus.read(0xf41f+i));
      return { input, bytes, sp:cpu.eval('SP') };
    });
  }, {expected:Array.from(rom), inputs:['PRINT 1+1','? 1+1','print abs(2)','REM hello','DATA 1,2','GOTO 100','PRINT 0','PRINT 10','PRINT 255','PRINT 256','PRINT &H100','PRINT \"a+b\"','DATA 1,2:PRINT 4','GO TO 100',"' hi",'PRINT SIN(0)','FOR I=1 TO 10']});
  const expected = [[0x91,0x20,0x12,0xf1,0x12], [0x91,0x20,0x12,0xf1,0x12],
    [0x91,0x20,0xff,0x86,0x28,0x13,0x29], [0x8f,0x20,0x68,0x65,0x6c,0x6c,0x6f],
    [0x84,0x20,0x31,0x2c,0x32], [0x89,0x20,0x0e,0x64,0x00], [0x91,0x20,0x11], [0x91,0x20,0x0f,0x0a],
    [0x91,0x20,0x0f,0xff], [0x91,0x20,0x1c,0x00,0x01], [0x91,0x20,0x0c,0x00,0x01],
    [0x91,0x20,0x22,0x61,0x2b,0x62,0x22], [0x84,0x20,0x31,0x2c,0x32,0x3a,0x91,0x20,0x15],
    [0x89,0x20,0x0e,0x64,0x00], [0x3a,0x8f,0xe6,0x20,0x68,0x69], [0x91,0x20,0xff,0x89,0x28,0x11,0x29],
    [0x82,0x20,0x49,0xef,0x12,0x20,0xd9,0x20,0x0f,0x0a]];
  for (let i=0; i<expected.length; i++) {
    assert.deepEqual(results[i].bytes, expected[i], results[i].input);
    assert.equal(results[i].sp, 0xeff2, `Return stack: ${results[i].input}`);
    console.log(JSON.stringify(results[i]));
  }
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
