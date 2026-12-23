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
  for(const {start,limit,step,first,expectedError=false} of [{start:1,limit:3,step:1,first:3},{start:1,limit:4,step:2,first:3},{start:3,limit:1,step:1,first:3},{start:0,limit:0,step:1,first:0},{start:-1,limit:1,step:1,first:1},{start:-32768,limit:-32767,step:1,first:-32767},{start:32766,limit:32767,step:1,first:32767,expectedError:true},{start:32767,limit:32766,step:1,first:32767,expectedError:true}]){
   const second=limit;
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};for(const hook of [0xff3e,0xff43,0xff48,0xff66,0xff6b,0xff70,0xffa2,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xfef8])bus.write(hook,0xc9);
   bus.write(0xf87c,1);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xfbd8,0);bus.write(0xf7c4,0);
   word(0xf6c2,0xe200);word(0xf6c4,0xe200);word(0xf6c6,0xe210);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);for(let i=0;i<24;i++)bus.write(0xe200+i,0xa0+i);
   const num=n=>n>=0&&n<=10?[0x11+n]:[0x1c,n&255,(n>>>8)&255];
   const body=[0x82,0x49,0x25,0xef,...num(start),0xd9,...num(limit),0xdc,...num(step),0x3a,0x41,0x25,0xef,0x49,0x25,0x3a,0x83,0x49,0x25,0];const base=0xe300,next=base+4+body.length;
   word(base,next);word(base+2,10);for(let i=0;i<body.length;i++)bus.write(base+4+i,body[i]);word(next,0);bus.write(base-1,0);word(0xf676,base);word(0xf6c2,next+2);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf000,0x4601);bus.write(0xf85f,0);bus.write(0xf415,0);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval('PC=0x479e; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe400; A=0; F=0x40; IFF1=0; ackINT=false; T=-1;');
   let visits=0,stubs=0,cycles=0;const events=[];const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),iff1:!!cpu.eval('IFF1')});const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x4601)visits++;if(pc===0x7304 && (bus.read(cpu.eval('SP'))|(bus.read((cpu.eval('SP')+1)&65535)<<8))===0x6417)break;const spNow=cpu.eval('SP'), retNow=bus.read(spNow)|(bus.read((spNow+1)&65535)<<8);
     if((pc===0x0028&&(retNow===0x4568||retNow===0x45f6))||(pc===0x0020&&retNow===0x3ff9)||(pc===0x0028&&retNow===0x65a5)){const entry=regs(),entryRAM=snapshot();let n=0;do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===retNow&&cpu.eval('T')<=0)&&n++<1000000);if(n>=1000000)throw new Error('BIOS did not return');events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;}
     if(pc===0x00ba){const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if(pc===0x406f && expectedError)break;if([0x4055,0x406f,0x6275].includes(pc))throw new Error(`BASIC error at ${pc.toString(16)}: ${start},${limit},${step}, DE=${cpu.eval("DE").toString(16)}`);}cpu.busClockPulsesZ80(1);}
   if(cycles>=1000000)throw new Error(`timeout at ${cpu.eval('PC').toString(16)}`);
   const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));rows.push({first,second,expectedError,varBase:next+2,before,after,stubs,visits,events,registers:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),iff1:!!cpu.eval('IFF1')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let state={pc:0x479e,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe400,a:0,f:0x40,iff1:false};let stubs=0,eventIndex=0;
  for(let i=0;i<32;i++){const event=row.events[eventIndex];state=continueBasicExpression(memory,state,{stopAt:[0x00ba,0x4055,0x406f,0x6275,0x7304,...(event?[event.entry.pc]:[])]});if(state.pc===0x406f && row.expectedError)break;if(state.pc===0x7304 && (memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8))===0x6417)break;if(state.pc===0x00ba){state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;stubs++;continue;}if(event&&state.pc===event.entry.pc){delete state.iff2;assert.deepEqual(state,event.entry,'BIOS entry');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(event.entryRAM),'BIOS entry RAM');memory.buffer(0xc000,0x4000).set(event.exitRAM);state={...event.exit};eventIndex++;continue;}throw new Error(`Unexpected boundary ${state.pc.toString(16)} ret=${(memory.read(state.sp)|(memory.read(state.sp+1)<<8)).toString(16)} event=${event?.entry.pc.toString(16)} eventret=${event?(event.entryRAM[event.entry.sp-0xc000]|(event.entryRAM[event.entry.sp+1-0xc000]<<8)).toString(16):"none"}`);}
  assert.equal(state.pc,row.expectedError?0x406f:0x7304);if(row.expectedError)assert.equal(state.de&255,6,"overflow error");assert.equal(eventIndex,row.events.length);assert.ok(eventIndex>0,'real BIOS should be exercised');assert.equal(stubs,row.stubs);assert.equal(memory.read(row.varBase+8)|(memory.read(row.varBase+9)<<8),row.first&65535,'A% result');delete state.iff2;assert.deepEqual(state,row.registers,`registers ${row.first},${row.second}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),'RAM mismatch');
 }
 console.log(`ROM BASIC RUN FOR/NEXT with positive STEP → program end: ${rows.length} cases matched, registers, IFF1 and 16 KiB RAM; prepared tokenized line, ISCNTC stubbed, real BIOS states replayed, stops at end cleanup or overflow error`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
