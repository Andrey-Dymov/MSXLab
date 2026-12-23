import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import { pathToFileURL } from 'node:url';
import assert from 'node:assert/strict';
const { MSX_BASIC_ROM_PATH: romPath, MSX_BASIC_WEBMSX_PATH: enginePath, MSX_BASIC_PLAYWRIGHT_PATH: playwrightPath, MSX_BASIC_CHROME_PATH: chromePath, MSX_BASIC_TEST_DISK_PATH: diskPath } = process.env;
const traceValue = process.env.MSX_BASIC_TRACE_VALUE || '1';
const inputs = {'0':[0,0,0,0,0,0,0,0,0], '1':[0x41,0x10,0,0,0,0,0,0,0], '-1':[0xc1,0x10,0,0,0,0,0,0,0]};
if (!(traceValue in inputs)) throw new Error('MSX_BASIC_TRACE_VALUE must be 0, 1 or -1');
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
  const result = await page.evaluate(({expected, input}) => {
    const machine=WMSX.room.machine; machine.userPause(true,false);
    const cpu=machine.eval('cpu'), bus=machine.eval('bus');
    for(let i=0x268c;i<0x3fff;i++) if(bus.read(i)!==expected[i]) throw new Error(`ROM differs at ${i.toString(16)}`);
    const sentinel=0xc123, stack=0xeff0, dac=0xf7f6;
    for(const [i,v] of input.entries())bus.write(dac+i,v);
    bus.write(0xf663,4);bus.write(stack,sentinel&255);bus.write(stack+1,sentinel>>>8);
    cpu.reset();cpu.eval(`PC=0x29ac; SP=${stack}; HL=0xe100; A=0; F=0; IFF1=0; ackINT=false; T=-1;`);
    let clocks=0, prev=null, events=[], visited=new Set();
    while(clocks++<10000000){
      if(cpu.eval('T')<=0){
        let pc=cpu.eval('PC'); if(pc===sentinel)break;
        if(prev && [0xcd,0xc4,0xcc,0xd4,0xdc,0xe4,0xec,0xf4,0xfc,0xc7,0xcf,0xd7,0xdf,0xe7,0xef,0xf7,0xff].includes(prev.op) && pc!==((prev.pc+prev.len)&65535)){
          let k=`${prev.pc.toString(16)}→${pc.toString(16)}`; if(!visited.has(k)){visited.add(k);events.push(k)}
        }
        let op=bus.read(pc); prev={pc,op,len:(op&0xc7)===0xc7?1:3};
      }
      cpu.busClockPulsesZ80(1);
    }
    return {returned:cpu.eval('PC')===sentinel,pc:cpu.eval('PC'),clocks,dac:Array.from({length:9},(_,i)=>bus.read(dac+i)),events};
  },{expected:Array.from(rom), input:inputs[traceValue]});
  assert.equal(result.returned, true, 'SIN did not return to the prepared caller');
  if (traceValue === '1') assert.deepEqual(result.dac, [0x40,0x84,0x14,0x70,0x98,0x48,0x07,0x92,0x90], 'Unexpected SIN(1) DAC');
  if (traceValue === '-1') {
    assert.deepEqual(result.dac, [0xc0,0x84,0x14,0x70,0x98,0x48,0x07,0x92,0x90], 'Unexpected SIN(-1) DAC');
    assert.ok(result.events.includes('29b6→2c80'), 'Missing negative-input branch');
  }
  if (traceValue === '0') assert.equal(result.dac[0], 0, 'Unexpected SIN(0) exponent');
  console.log(JSON.stringify({input:traceValue,...result},null,2));

} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
