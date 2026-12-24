// Isolated MSX1 PAL oracle for DEFINT, using existing authorized ROM/WebMSX.
// Does not touch the user's emulator and emits no audio.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) {
  if (!process.env[name]) throw Error(`Missing ${name}`);
}
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const source='10 SCREEN 2:A$="R3"\n20 CLS:DRAW "BM20,20A0C15BC15R3":POKE &HC100+0*3,PEEK(&HFCB7):POKE &HC101+0*3,POINT(21,20):POKE &HC102+0*3,PEEK(&HFCB9)\n30 CLS:DRAW "BM20,20A0C15NC15R3":POKE &HC100+1*3,PEEK(&HFCB7):POKE &HC101+1*3,POINT(21,20):POKE &HC102+1*3,PEEK(&HFCB9)\n40 CLS:DRAW "BM20,20A0C15BA0R3":POKE &HC100+2*3,PEEK(&HFCB7):POKE &HC101+2*3,POINT(21,20):POKE &HC102+2*3,PEEK(&HFCB9)\n50 CLS:DRAW "BM20,20A0C15NA0R3":POKE &HC100+3*3,PEEK(&HFCB7):POKE &HC101+3*3,POINT(21,20):POKE &HC102+3*3,PEEK(&HFCB9)\n60 CLS:DRAW "BM20,20A0C15BS4R3":POKE &HC100+4*3,PEEK(&HFCB7):POKE &HC101+4*3,POINT(21,20):POKE &HC102+4*3,PEEK(&HFCB9)\n70 CLS:DRAW "BM20,20A0C15NS4R3":POKE &HC100+5*3,PEEK(&HFCB7):POKE &HC101+5*3,POINT(21,20):POKE &HC102+5*3,PEEK(&HFCB9)\n80 CLS:DRAW "BM20,20A0C15BXA$;":POKE &HC100+6*3,PEEK(&HFCB7):POKE &HC101+6*3,POINT(21,20):POKE &HC102+6*3,PEEK(&HFCB9)\n90 CLS:DRAW "BM20,20A0C15NXA$;":POKE &HC100+7*3,PEEK(&HFCB7):POKE &HC101+7*3,POINT(21,20):POKE &HC102+7*3,PEEK(&HFCB9)\n110 GOTO 220\n220 GOTO 220';
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});
  const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
  await page.evaluate(({source,expected})=>{
    const m=WMSX.room.machine,bus=m.eval('bus');
    for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');
    m.eval('bios').getKeyboardExtension().typeString(`NEW\r${source.replaceAll('\n','\r')}\rRUN\r`);
  },{source,expected:[...rom]});
  let observed;
  for(let step=0;step<350;step++) {
    observed=await page.evaluate(()=>{
      const m=WMSX.room.machine;for(let i=0;i<50;i++)m.videoClockPulse();
      const bus=m.eval('bus'),vdp=m.eval('vdp'),regs=vdp.eval('register'),vram=vdp.eval('vram');
      const base=(regs[2]&15)*1024, line=bus.read(0xf41c)|(bus.read(0xf41d)<<8);
      const screen=Array.from({length:24},(_,r)=>String.fromCharCode(...vram.slice(base+r*40,base+r*40+40)).trimEnd()).join('\n');
      return {line,screen:'',errorCode:bus.read(0xf663),results:Array.from({length:24},(_,i)=>bus.read(0xc100+i))};
    });
    if(observed.line===220)break;
  }
  assert.equal(observed.line,220,`Oracle did not reach end marker; screen: ${observed.screen}`);
  assert.deepEqual(observed.results,Array.from({length:8},(_,i)=>i%2?[20,15,20]:[23,4,20]).flat());
  const js='not-run';
  console.log(JSON.stringify({reference:'WebMSX 6.0.8 MSX1 PAL',program:source,observed,application:js},null,2));
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
