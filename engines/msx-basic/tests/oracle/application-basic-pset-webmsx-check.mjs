// Silent MSX1 PAL BIOS SETC oracle for SCREEN 2 color/pattern bytes.
// CPU runs in isolation; audio is disabled and no sound samples are requested.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createMsxPset} from '../../src/experiments/application-basic/port6502/msx-pset.mjs';
import {createMsxVideo} from '../../src/experiments/application-basic/port6502/msx-video.mjs';

for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});
  const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const cases=[
    {bits:0,attributes:4,color:15,x:0},
    {bits:128,attributes:0xf4,color:4,x:0},
    {bits:128,attributes:0xf4,color:15,x:1},
    {bits:128,attributes:0xf4,color:6,x:1},
    {bits:254,attributes:0xf4,color:2,x:7},
    {bits:255,attributes:0xf4,color:2,x:0},
    {bits:0,attributes:0x64,color:4,x:2},
  ];
  const reference=await page.evaluate(({expected,cases})=>{
    const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus'),vdp=m.eval('vdp'),vram=vdp.eval('vram');
    for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');
    const result=[];
    for(const item of cases) {
      bus.write(0xfcaf,2); // SCRMOD
      bus.write(0xf92a,0);bus.write(0xf92b,0); // CLOC = pattern byte 0
      bus.write(0xf92c,0x80>>item.x); // CMASK
      bus.write(0xf3f2,item.color); // ATRBYT
      vram[0]=item.bits;vram[0x2000]=item.attributes;
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
      cpu.reset();cpu.eval('PC=0x0120; SP=0xf000; HL=0; B=0; C=0; DE=0; A=0; F=0; IFF1=0; ackINT=false; T=-1;');
      let n=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&n++<1000000)cpu.busClockPulsesZ80(1);
      if(n>=1000000)throw Error(`SETC timeout, PC=${cpu.eval('PC').toString(16)}`);
      result.push({...item,afterBits:vram[0],afterAttributes:vram[0x2000]});
    }
    return result;
  },{expected:[...rom],cases});
  for(const row of reference) {
    const video=createMsxVideo();video.screen2(0,15,4,4);video.write(0,row.bits);video.write(0x2000,row.attributes);
    const state={screenMode:2,colors:[15,4,4],MEM:new Uint8Array(65536)};
    const tokens=[40,row.x,44,0,41,44,row.color,0];let pos=0;
    const services={CHRGOT:()=>tokens[pos],CHRGET(){pos++;return tokens[pos];},FRMEVL_C(){return tokens[pos++];},expr_require_end(){assert.equal(tokens[pos],0);},FCERR(){throw Error('illegal function call');},SNERR(){throw Error('syntax');}};
    createMsxPset({services,state,video}).execute();
    row.application={afterBits:video.read(0),afterAttributes:video.read(0x2000)};
    assert.deepEqual(row.application,{afterBits:row.afterBits,afterAttributes:row.afterAttributes},`SETC ${JSON.stringify(row)}`);
  }
  console.log(JSON.stringify({reference:'WebMSX 6.0.8 MSX1 PAL BIOS SETC',audio:'disabled; CPU only, no samples',rows:reference},null,2));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
