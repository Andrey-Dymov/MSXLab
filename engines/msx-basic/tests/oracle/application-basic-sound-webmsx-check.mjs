// Silent MSX1 PAL ROM oracle: SOUND reaches WRTPSG, which is intercepted
// before any PSG write. Audio is disabled and no samples are requested.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createMsxSound} from '../../src/experiments/application-basic/port6502/msx-sound.mjs';

for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});
  const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const cases=[[0,0],[0,255],[1,255],[7,0],[7,62],[7,255],[13,255],[14,0],[15,0],[-1,0],[0,-1],[0,256],[1.9,10.9],[-0.5,1],[0,-0.5],[13.9,10],[14.1,10]];
  const rows=await page.evaluate(({expected,cases})=>{
    const machine=WMSX.room.machine;machine.userPause(true,false);
    const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');
    const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)}, readword=p=>bus.read(p)|(bus.read(p+1)<<8);
    const rows=[];
    for(const [register,value] of cases) {
      for(const hook of [0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xffa2,0xfef8,0xff9d,0xfee9,0xff52])bus.write(hook,0xc9);
      bus.write(0xf3b0,40);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf6aa,0);bus.write(0xf6a9,0);word(0xf6af,0xa5a5);bus.write(0xf415,0);bus.write(0xf87c,1);bus.write(0xf85f,0);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf676,0xe200);word(0xe200,0);word(0xf6c2,0xe202);
      for(const text of [`10 SOUND ${register},${value}`,'20 END']) {
        word(0xf000,0xc123);bus.write(0xe0ff,0);for(let i=0;i<text.length;i++)bus.write(0xe100+i,text.charCodeAt(i));bus.write(0xe100+text.length,0);
        cpu.reset();cpu.eval('PC=0x4173; SP=0xf000; HL=0xe0ff; B=0x12; C=0x34; DE=0x5678; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;');
        let cycles=0;while(!(cpu.eval('PC')===0x4134 && cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
        if(cycles>=1000000)throw Error(`input timeout SOUND ${register},${value}`);
      }
      bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xfbd8,0);bus.write(0xf7c4,0);word(0xf000,0x4601);
      bus.write(0xe0ff,0);for(const [i,c] of [...'RUN'].entries())bus.write(0xe100+i,c.charCodeAt(0));bus.write(0xe103,0);
      cpu.reset();cpu.eval('PC=0x4173; SP=0xf000; HL=0xe0ff; B=0x12; C=0x34; DE=0xe400; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;');
      let cycles=0;while(!(cpu.eval('PC')===0x014a&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
      if(cycles>=1000000)throw Error('RUN entry timeout');
      {const sp=cpu.eval('SP'),ret=readword(sp);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; A=0; F=0x44; T=-1;`);}
      cycles=0;while(!(cpu.eval('PC')===0x479e&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
      if(cycles>=1000000)throw Error('RUN dispatch timeout');
      const writes=[];let error=null,done=false;
      for(cycles=0;cycles<1000000;cycles++) {
        if(cpu.eval('T')<=0) {
          const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);
          if(pc===0x7304&&ret===0x6417){done=true;break;}
          if(pc===0x475a){error='illegal function call';done=true;break;}
          if(pc===0x4055){error='syntax';done=true;break;}
          if(pc===0x0093){writes.push({register:cpu.eval('A'),value:cpu.eval('DE')&255});cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);continue;}
          if(pc===0x0018||pc===0x014a||pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}
        }
        cpu.busClockPulsesZ80(1);
      }
      if(!done)throw Error(`SOUND ${register},${value} timeout pc=${cpu.eval('PC').toString(16)}`);
      rows.push({register,value,error,writes});
    }
    return rows;
  },{expected:[...rom],cases});
  for(const row of rows) {
    let position=44,index=0,event=null,error=null;
    const s={FRMEVL_C(){return [row.register,row.value][index++];},CHRGOT(){return position;},CHRGET(){position=0;},expr_require_end(){},FCERR(){throw Error('illegal function call');},SNERR(){throw Error('syntax');}};
    try {createMsxSound({services:s,onWrite(e){event={register:e.register,value:e.value};}}).execute();} catch(e){error=e.message;}
    row.application={error,writes:event?[event]:[]};
  }
  console.log(JSON.stringify({reference:'WebMSX 6.0.8 MSX1 PAL',audio:'disabled; WRTPSG intercepted; no PSG samples',rows},null,2));
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
