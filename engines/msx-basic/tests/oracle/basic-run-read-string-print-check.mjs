import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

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
  for(let i=0x4601;i<=0x4665;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
  const rows=[];
  for(const first of ["","A","A,B"])for(const second of ["","B","CD"]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};for(const hook of [0xff3e,0xff43,0xff48,0xff66,0xff6b,0xff70,0xffa2,0xff52,0xff9d,0xfee9,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xfef8])bus.write(hook,0xc9);
   bus.write(0xf3b0,40);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf87c,1);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xfbd8,0);bus.write(0xf7c4,0);
   word(0xf6c2,0xe200);word(0xf6c4,0xe200);word(0xf6c6,0xe210);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);for(let i=0;i<24;i++)bus.write(0xe200+i,0xa0+i);
   const body=[0x84,0x22,...Array.from(first,x=>x.charCodeAt(0)),0x22,0x2c,0x22,...Array.from(second,x=>x.charCodeAt(0)),0x22,0x3a,0x87,0x41,0x24,0x2c,0x42,0x24,0x3a,0x91,0x41,0x24,0xf1,0x42,0x24,0];const base=0xe300,next=base+4+body.length;
   word(base,next);word(base+2,10);for(let i=0;i<body.length;i++)bus.write(base+4+i,body[i]);word(next,0);bus.write(base-1,0);word(0xf676,base);word(0xf6c2,next+2);word(0xf674,0xe900);word(0xf672,0xed00);word(0xf000,0x4601);bus.write(0xf85f,0);bus.write(0xf415,0);bus.write(0xf661,0);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval('PC=0x479e; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe400; A=0; F=0x40; IFF1=0; ackINT=false; T=-1;');
   let visits=0,stubs=0,cycles=0,printed=[], events=[];const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),iff1:!!cpu.eval('IFF1')});const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x4601)visits++;if(pc===0x411e||pc===0x40fd)break;if(pc===0x00ba){const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if(pc===0x0028 && (bus.read(cpu.eval('SP'))|(bus.read((cpu.eval('SP')+1)&65535)<<8))===0x4bd8){const entry=regs(),entryRAM=snapshot(),sp=entry.sp,ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);let n=0;do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&n++<1000000);if(n>=1000000)throw new Error('GETYPR did not return');events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;}if(pc===0x014a||pc===0x0018){if(pc===0x0018)printed.push(cpu.eval('A'));const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if([0x4055,0x406f,0x6275].includes(pc))throw new Error(`BASIC error at ${pc.toString(16)} E=${(cpu.eval('DE')&255)} first=${first} second=${second} FRETOP=${(bus.read(0xf69b)|(bus.read(0xf69c)<<8)).toString(16)} STREND=${(bus.read(0xf6c6)|(bus.read(0xf6c7)<<8)).toString(16)}`);}cpu.busClockPulsesZ80(1);}
   if(cycles>=1000000)throw new Error(`timeout at ${cpu.eval('PC').toString(16)}`);
   const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));rows.push({first,second,before,after,stubs,visits,printed,events,registers:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),iff1:!!cpu.eval('IFF1')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let state={pc:0x479e,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe400,a:0,f:0x40,iff1:false};let visits=0,stubs=0,printed=[],eventIndex=0;
  for(let i=0;i<128;i++){state=continueBasicExpression(memory,state,{stopAt:[0x00ba,0x014a,0x0018,0x0028,0x4055,0x406f,0x6275,0x411e,0x40fd]});if(state.pc===0x411e||state.pc===0x40fd)break;if(state.pc===0x00ba){state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;stubs++;continue;}if(state.pc===0x0028){const event=row.events[eventIndex++];delete state.iff2;assert.deepEqual(state,event.entry,'GETYPR entry');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(event.entryRAM),'GETYPR RAM');memory.buffer(0xc000,0x4000).set(event.exitRAM);state={...event.exit};continue;}if(state.pc===0x014a||state.pc===0x0018){if(state.pc===0x0018)printed.push(state.a);const pc=state.pc;state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;if(pc===0x014a){state.a=0;state.f=0x44;}continue;}throw new Error(`Unexpected boundary ${state.pc.toString(16)}`);}
  assert.equal(state.pc,0x411e);assert.equal(eventIndex,row.events.length);assert.ok(eventIndex>0);assert.equal(stubs,row.stubs);assert.ok(row.visits>=2);assert.deepEqual(printed,row.printed);assert.equal(String.fromCharCode(...printed),`${row.first}${row.second}\r\n`);delete state.iff2;assert.deepEqual(state,row.registers,`registers ${row.first},${row.second}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),'RAM mismatch');
 }
 console.log(`ROM BASIC RUN → DATA/READ strings → PRINT concatenation → READY entry: ${rows.length} cases matched, registers, IFF1 and 16 KiB RAM; prepared tokenized line, OUTDO/ISFLIO/ISCNTC stubbed, real GETYPR replayed, stops before READY output`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
