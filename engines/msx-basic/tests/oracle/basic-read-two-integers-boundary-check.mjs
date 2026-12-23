import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let i=0x4b9f;i<=0x4c2e;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});const rows=[];
  for(const text of ['256,1024','32767,-1','-32768,32767','-1,0','1024,-256',' 42, -2']){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};for(const hook of [0xff48,0xffa2,0xff66,0xff6b,0xff70])bus.write(hook,0xc9);
   bus.write(0xf87c,1);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);word(0xf6c2,0xe200);word(0xf6c4,0xe200);word(0xf6c6,0xe210);word(0xf6c8,0xe305);
   for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);for(let i=0;i<32;i++)bus.write(0xe200+i,0xa0+i);
   bus.write(0xe100,0x41);bus.write(0xe101,0x25);bus.write(0xe102,0x2c);bus.write(0xe103,0x42);bus.write(0xe104,0x25);bus.write(0xe105,0);
   word(0xe300,0xe340);word(0xe302,10);bus.write(0xe304,0x84);bus.write(0xe305,0x2c);for(let i=0;i<text.length;i++)bus.write(0xe306+i,text.charCodeAt(i));bus.write(0xe306+text.length,0);word(0xe340,0);
   word(0xf000,0xc123);const before=snapshot();cpu.reset();cpu.eval('PC=0x4b9f; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe400; A=0x41; F=0; IFF1=0; ackINT=false; T=-1;');
   let cycles=0;const events=[];
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if([0xc123,0x406f,0x4055,0x6275].includes(pc))break;
    const spNow=cpu.eval('SP'),retNow=bus.read(spNow)|(bus.read((spNow+1)&65535)<<8);if((pc===0x014a&&retNow===0x4bd4)||(pc===0x0028&&retNow===0x4bd8)){const entry=regs(),entryRAM=snapshot(),sp=entry.sp,ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);let n=0;do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&n++<1000000);if(n>=1000000)throw new Error('BIOS did not return');events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;}}
    cpu.busClockPulsesZ80(1);
   }if(cycles>=1000000)throw new Error(`READ timeout at ${cpu.eval('PC').toString(16)}`);rows.push({text,before,events,final:regs(),finalRAM:snapshot()});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let state={pc:0x4b9f,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe400,a:0x41,f:0};
  for(const event of row.events){state=continueBasicExpression(memory,state,{stopAt:[event.entry.pc]});assert.deepEqual(state,event.entry,`${row.text}: BIOS entry`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(event.entryRAM),`${row.text}: BIOS entry RAM`);memory.buffer(0xc000,0x4000).set(event.exitRAM);state={...event.exit};}
  state=continueBasicExpression(memory,state,{stopAt:[0xc123,0x406f,0x4055,0x6275]});assert.equal(state.pc,0xc123,`${row.text}: READ did not return`);assert.deepEqual(state,row.final,`${row.text}: registers`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.finalRAM),`${row.text}: RAM`);const [first,second]=row.text.split(',').map(Number);
  assert.equal(memory.read(0xe203)|(memory.read(0xe204)<<8),first & 65535,`${row.text}: first value`);
  assert.equal(memory.read(0xe208)|(memory.read(0xe209)<<8),second & 65535,`${row.text}: second value`);
  const dataPointer=memory.read(0xf6c8)|(memory.read(0xf6c9)<<8);
  assert.equal(dataPointer,0xe306+row.text.length,`${row.text}: DATA pointer`);
 }
 console.log(`ROM READ two signed integer DATA assignments: ${rows.length} cases matched, real BIOS states replayed; prepared program and DATA pointer`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
