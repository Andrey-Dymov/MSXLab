// Isolated MSX1 PAL GRP: oracle. Audio is disabled; the probe only reads VRAM
// and BASIC system variables. It never uses the user's running emulator.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});
  const page=await browser.newPage();
  const cases=[
    {name:'baseline',body:'PSET(16,24),4'},
    {name:'one_char',body:'PSET(16,24),4:PRINT#1,"A";'},
    {name:'two_chars',body:'PSET(16,24),4:PRINT#1,"AB";'},
    {name:'newline',body:'PSET(16,24),4:PRINT#1,"A"'},
    {name:'space',body:'PSET(16,24),4:PRINT#1," ";'},
    {name:'explicit_output',open:'OPEN"GRP:" FOR OUTPUT AS #1',body:'PSET(16,24),4:PRINT#1,"A";'},
  ];
  const results=[];
  for(const item of cases) {
    await page.goto(`http://127.0.0.1:${server.address().port}/`);
    await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
    const source=`NEW\r10 SCREEN 2:COLOR 15,4,4:${item.open??'OPEN"GRP:"AS#1'}\r20 ${item.body}\r90 GOTO 90\rRUN\r`;
    await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:[...rom]});
    let result;
    for(let step=0;step<300;step++) {
      result=await page.evaluate(()=>{
        const m=WMSX.room.machine;for(let i=0;i<50;i++)m.videoClockPulse();
        const bus=m.eval('bus'),vdp=m.eval('vdp'),vram=vdp.eval('vram');
        const word=a=>bus.read(a)|(bus.read(a+1)<<8);
        return {line:word(0xf41c),mode:bus.read(0xfcaf),x:word(0xfcb7),y:word(0xfcb9),vram:Array.from(vram.slice(0,0x4000))};
      });
      if(result.mode===2 && result.line===90)break;
    }
    assert.equal(result.mode,2,`${item.name}: SCREEN 2 not entered`);
    assert.equal(result.line,90,`${item.name}: program did not reach marker`);
    results.push({name:item.name,...result});
  }
  const baseline=results[0].vram;
  const rows=results.map(({vram,...item})=>({ ...item,
    changed:vram.flatMap((value,address)=>value===baseline[address]?[]:[{address,before:baseline[address],after:value}]),
  }));
  console.log(JSON.stringify({reference:'WebMSX 6.0.8 MSX1 PAL',audio:'disabled; no PSG samples',rows},null,2));
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
