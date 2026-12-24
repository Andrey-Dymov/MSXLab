// Silent differential of SCREEN 2 BASIC PAINT against isolated MSX1 PAL.
// Compare full pattern/color VRAM after seeding the application with the
// reference pre-LINE frame; no user session or sound samples are involved.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[key])throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});const page=await browser.newPage();
 const cases=['PAINT (16,13),6,15'];
 for(const statement of cases) {
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(1500);
  const source=`NEW\r10 SCREEN 2:COLOR 15,4,4:LINE (8,8)-(25,19),15,B:PSET(16,13),4:POKE &HC1F0,1\r20 IF PEEK(&HC1F1)=0 THEN 20\r30 ${statement}:POKE &HC1F0,2\r40 GOTO 40\rRUN\r`;
  await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');bus.write(0xc1f0,0);bus.write(0xc1f1,0);m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:[...rom]});
  async function waitStage(stage) {
   let result;
   for(let step=0;step<300;step++) {
    result=await page.evaluate(()=>{const m=WMSX.room.machine;for(let i=0;i<50;i++)m.videoClockPulse();const b=m.eval('bus');return {marker:b.read(0xc1f0),line:b.read(0xf41c)|(b.read(0xf41d)<<8)};});
    if(result.marker===stage)return result;
   }
   throw Error(`${statement}: stage ${stage} timeout, ${JSON.stringify(result)}`);
  }
  await waitStage(1);
  const baseline=await page.evaluate(()=>{const m=WMSX.room.machine,v=m.eval('vdp').eval('vram');return {pattern:[...v.slice(0,0x1800)],color:[...v.slice(0x2000,0x3800)]};});
  const sample=(v,x,y)=>{const a=((y>>3)*256)+(x&0xf8)+(y&7),bit=0x80>>(x&7),p=v.pattern[a],c=v.color[a];return (p&bit)?c>>4:c&15;};
  const points=[[16,13],[8,8],[9,8],[25,8],[8,9],[25,9],[8,19],[25,19],[0,0]];
  console.log('BASELINE',JSON.stringify(points.map(([x,y])=>({x,y,color:sample(baseline,x,y)}))));
  await page.evaluate(()=>WMSX.room.machine.eval('bus').write(0xc1f1,1));await waitStage(2);
  const reference=await page.evaluate(()=>{const m=WMSX.room.machine,v=m.eval('vdp').eval('vram'),b=m.eval('bus'),word=a=>b.read(a)|(b.read(a+1)<<8);return {pattern:[...v.slice(0,0x1800)],color:[...v.slice(0x2000,0x3800)],x:word(0xfcb7),y:word(0xfcb9)};});
  const machine=createMachine({dialect:'msx'});machine.initialize();machine.loadText(`10 SCREEN 2:COLOR 15,4,4:LINE (8,8)-(25,19),15,B:PSET(16,13),4\n20 ${statement}:END`);machine.prepareRun();machine.runSlice(4);
  const video=machine.state.msxVideo;for(let i=0;i<0x1800;i++){video.write(i,baseline.pattern[i]);video.write(0x2000+i,baseline.color[i]);}const seeded={pattern:Array.from({length:0x1800},(_,i)=>video.read(i)),color:Array.from({length:0x1800},(_,i)=>video.read(0x2000+i))};
  console.log('APP_SEED',JSON.stringify({samePattern:seeded.pattern.every((v,i)=>v===baseline.pattern[i]),sameColor:seeded.color.every((v,i)=>v===baseline.color[i]),samples:points.map(([x,y])=>({x,y,color:sample(seeded,x,y)}))}));
  machine.runSlice(1000);
  const actual={pattern:Array.from({length:0x1800},(_,i)=>video.read(i)),color:Array.from({length:0x1800},(_,i)=>video.read(0x2000+i)),x:machine.state.graphicsCursor.x&65535,y:machine.state.graphicsCursor.y&65535};
  const diffs=[];for(const key of ['pattern','color'])for(let i=0;i<0x1800;i++)if(actual[key][i]!==reference[key][i])diffs.push({kind:key,offset:i,actual:actual[key][i],expected:reference[key][i]});
  console.log(JSON.stringify({statement,differences:diffs.length,first:diffs.slice(0,60),cursor:{expected:[reference.x,reference.y],actual:[actual.x,actual.y]}}));
  if (actual.x!==reference.x || actual.y!==reference.y || diffs.length) console.log('DIFFERENCE',statement);
 }
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
