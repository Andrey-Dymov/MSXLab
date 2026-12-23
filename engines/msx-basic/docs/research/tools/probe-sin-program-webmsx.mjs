import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [start,end] of [[0x29ac,0x29ce],[0x39de,0x39ff],[0x4601,0x4665],[0x4efc,0x4f46]])for(let i=start;i<=end;i++)if(bus.read(i)!==expected[i])throw new Error(`Different mapped ROM at ${i.toString(16)}`);
  const rows=[];
  for(const first of [""])for(const second of [""]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};for(const hook of [0xff3e,0xff43,0xff48,0xff66,0xff6b,0xff70,0xffa2,0xff52,0xff9d,0xfee9,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xfef8])bus.write(hook,0xc9);
   bus.write(0xf3b0,40);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf87c,1);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xfbd8,0);bus.write(0xf7c4,0);
   word(0xf6c2,0xe200);word(0xf6c4,0xe200);word(0xf6c6,0xe210);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);for(let i=0;i<24;i++)bus.write(0xe200+i,0xa0+i);
   const body=[0x91,0x20,0xff,0x89,0x28,0x12,0x29,0];const base=0xe300,next=base+4+body.length;
   word(base,next);word(base+2,10);for(let i=0;i<body.length;i++)bus.write(base+4+i,body[i]);word(next,0);bus.write(base-1,0);word(0xf676,base);word(0xf6c2,next+2);word(0xf674,0xe900);word(0xf672,0xed00);word(0xf000,0x4601);bus.write(0xf85f,0);bus.write(0xf415,0);bus.write(0xf661,0);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval('PC=0x479e; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe400; A=0; F=0x40; IFF1=0; ackINT=false; T=-1;');
   let cycles=0, seen=[],targets=[0x4601,0x4efc,0x4f21,0x4f37,0x4f3b,0x4f41,0x29ac];while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(targets.includes(pc))seen.push(pc);if(pc===0x29ac)break;if([0x4055,0x406f,0x6275,0x411e,0x40fd].includes(pc))throw new Error(`unexpected end ${pc.toString(16)}`);if(pc===0x00ba||pc===0x014a||pc===0x0018){const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}}cpu.busClockPulsesZ80(1)}
   if(cycles>=1000000)throw new Error(`timeout at ${cpu.eval('PC').toString(16)}`);rows.push({seen:seen.map(x=>x.toString(16)),dac:Array.from({length:9},(_,i)=>bus.read(0xf7f6+i))});
  }return rows;
 },{expected:Array.from(rom)});

 assert.deepEqual(rows,[{seen:['4601','4efc','4f21','4f37','4f3b','4f41','29ac'],dac:[0x41,0x10,0,0,0,0,0,0,0]}]);
 console.log('Tokenized PRINT SIN(1): dispatcher reached $29AC with DAC=1; execution stops at SIN entry');
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
