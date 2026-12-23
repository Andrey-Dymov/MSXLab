import { executeBiosInitio } from '../../src/core/bios-initio.mjs';
import { executeBiosPlayInterrupt } from '../../src/core/bios-play-interrupt.mjs';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
import { startBiosMusic } from '../../src/core/bios-start-music.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
import { stepBiosPlayQueue } from '../../src/core/bios-play-queue.mjs';
import { getBiosPlayVoicePointer } from '../../src/core/bios-play-voice-pointer.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { processBasicInputLine, processBasicInputLineToDirectBios } from '../../src/rom/basic-input-line-flow.mjs';
import { dispatchBasicDirectInput } from '../../src/rom/basic-direct-dispatch-flow.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
import { stepBasicRunGosubStart } from '../../src/rom/basic-run-gosub-start.mjs';
import { loadBasicSourceLine, runBasicSource } from '../../src/rom/basic-program-runtime.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let i=0x4173;i<=0x41b3;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});const results=[];
  for(const [lines,expectedValue] of [[['10 PLAY "C","E","G"','20 END'],'CEG']])for(const flags of [0]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};const readword=p=>bus.read(p)|(bus.read(p+1)<<8);
   for(const hook of [0xffc5,0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xffa2,0xfef8,0xff9d,0xfee9,0xff52])bus.write(hook,0xc9);
   
   // INITIO expects the BASIC memory allocator to have chosen the queue area.
   word(0xf3f3,0xf959);word(0xf000,0xc123);
   const initBefore=snapshot(), initPsg=machine.psg;
   for(let i=0;i<16;i++){initPsg.outputA0(i);initPsg.outputA1(0);}initPsg.outputA0(15);initPsg.outputA1(15);initPsg.outputA0(0);
   cpu.reset();cpu.eval('PC=0x003b; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;');
   let initCycles=0,controllerValue;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&initCycles++<1000000){if(cpu.eval('T')<=0&&cpu.eval('PC')===0x1112)controllerValue=cpu.eval('A');cpu.busClockPulsesZ80(1);}
   if(initCycles>=1000000)throw Error('INITIO timeout');
   const initAfter=snapshot(),initPsgAfter=initPsg.eval('register.slice()'),initPsgSelected=initPsg.eval('registerAddress');
   bus.write(0xf3b0,40);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf6aa,0);bus.write(0xf6a9,0);word(0xf6af,0xa5a5);bus.write(0xf415,0);bus.write(0xf87c,1);bus.write(0xf85f,0);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf676,0xe200);word(0xe200,0);word(0xf6c2,0xe202);
   const before=snapshot(),inputs=[];let cycles=0;
   for(const text of lines){word(0xf000,0xc123);bus.write(0xe0ff,0);for(let i=0;i<text.length;i++)bus.write(0xe100+i,text.charCodeAt(i));bus.write(0xe100+text.length,0);const beforeInput=snapshot();
    cpu.reset();cpu.eval(`PC=0x4173; SP=0xf000; HL=0xe0ff; B=0x12; C=0x34; DE=0x5678; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
    cycles=0;while(!(cpu.eval('PC')===0x4134 && cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);if(cycles>=1000000)throw Error(`input timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
    inputs.push({text,beforeInput,afterInput:snapshot(),afterInputRegs:regs()});
   }
   const varBase=readword(0xf6c2);
   bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xfbd8,0);bus.write(0xf7c4,0);word(0xf000,0x4601);
   bus.write(0xe0ff,0);for(const [i,c] of [...'RUN'].entries())bus.write(0xe100+i,c.charCodeAt(0));bus.write(0xe103,0);
   const beforeRun=snapshot();cpu.reset();cpu.eval('PC=0x4173; SP=0xf000; HL=0xe0ff; B=0x12; C=0x34; DE=0xe400; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;');
   cycles=0;while(!(cpu.eval('PC')===0x014a&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);if(cycles>=1000000)throw Error(`RUN input timeout pc=${cpu.eval('PC').toString(16)}`);
   const biosEntry=regs(),biosEntryRAM=snapshot();const sp=cpu.eval('SP'),ret=readword(sp);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; A=0; F=0x44; T=-1;`);
   cycles=0;while(!(cpu.eval('PC')===0x479e&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);if(cycles>=1000000)throw Error(`RUN dispatch timeout pc=${cpu.eval('PC').toString(16)}`);
   const dispatchRegs=regs(),dispatchRAM=snapshot();let stubs=0,printed=[],events=[];cycles=0;
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(([0x0099,0x0150,0x0153,0x00f6,0x00f9].includes(pc)||(pc===0x0020&&ret===0x76e7))){
const entry=regs(),entryRAM=snapshot();let n=0;do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&n++<1000000);if(n>=1000000)throw Error(`BIOS timeout at ${pc.toString(16)}`);events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;}if(pc===0x7304&&ret===0x6417)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)printed.push(cpu.eval('A'));cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275].includes(pc))throw Error(`BASIC error ${lines.join(" | ")} at ${pc.toString(16)}`);}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   const afterRun=snapshot(),runRegs=regs();
   // Run the IRQ dispatcher against queues produced by the actual BASIC PLAY statement.
   const psg=machine.psg;
   for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(0);
   word(0xf000,0xc123);const irqBefore=snapshot();
   cpu.reset();cpu.eval('PC=0x0c73; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe200; A=0xaa; F=0x55; IFF1=0; ackINT=false; T=-1;');
   let irqCycles=0;while(!(cpu.eval('PC')===0x0c90&&cpu.eval('T')<=0)&&irqCycles++<1000000)cpu.busClockPulsesZ80(1);
   if(irqCycles>=1000000)throw Error(`IRQ timeout pc=${cpu.eval('PC').toString(16)}`);
   const irq={before:irqBefore,after:snapshot(),regs:regs(),psg:psg.eval('register.slice()'),selected:psg.eval('registerAddress')};
   results.push({initBefore,initAfter,controllerValue,initPsgAfter,initPsgSelected,lines,inputs,expectedValue,flags,before,varBase,beforeRun,biosEntry,biosEntryRAM,dispatchRegs,dispatchRAM,afterRun,runRegs,stubs,printed,events,irq});
  }return results;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.initBefore);
  const initPsg=new PsgRegisters({readController:()=>row.controllerValue});for(let i=0;i<16;i++){initPsg.write(0xa0,i);initPsg.write(0xa1,0);}initPsg.write(0xa0,15);initPsg.write(0xa1,15);initPsg.write(0xa0,0);
  const ports={write(port,value){if(port!==0x90)initPsg.write(port,value);},read(port){return initPsg.read(port);}};
  executeBiosInitio(memory,{pc:0x003b,sp:0xf000,hl:0x3456,bc:0x1234,de:0xabcd,a:0x55,f:0,iff1:false},ports);
  assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.initAfter),'JS INITIO RAM');assert.deepEqual(Array.from(initPsg.registers),row.initPsgAfter,'JS INITIO PSG');assert.equal(initPsg.selected,row.initPsgSelected,'JS INITIO selected PSG');
  const word=(p,v)=>{memory.write(p,v&255);memory.write(p+1,v>>>8)};
  memory.write(0xf3b0,40);memory.write(0xf678,0x7a);memory.write(0xf679,0xf6);memory.write(0xf69b,0);memory.write(0xf69c,0xe0);memory.write(0xf6aa,0);memory.write(0xf6a9,0);word(0xf6af,0xa5a5);memory.write(0xf415,0);memory.write(0xf87c,1);memory.write(0xf85f,0);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf676,0xe200);word(0xe200,0);word(0xf6c2,0xe202);
  assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.before),'BASIC starts after JS INITIO');
  for(const entry of row.inputs){memory.write(0xf000,0x23);memory.write(0xf001,0xc1);memory.write(0xe0ff,0);for(const [i,c] of [...entry.text].entries())memory.write(0xe100+i,c.charCodeAt(0));memory.write(0xe100+entry.text.length,0);
   assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(entry.beforeInput),`${entry.text}: before input RAM`);
   const input=loadBasicSourceLine(memory,entry.text,{a:0x55,f:row.flags,bc:0x1234,de:0x5678,sp:0xf000},{bufferAddress:0xe100});assert.deepEqual(input,entry.afterInputRegs,`${entry.text}: input regs`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(entry.afterInput),`${entry.text}: input RAM`);
  }
  memory.write(0xf662,1);memory.write(0xf6a5,0);memory.write(0xf7b7,0);memory.write(0xfbd8,0);memory.write(0xf7c4,0);memory.write(0xf000,1);memory.write(0xf001,0x46);memory.write(0xe0ff,0);for(const [i,c] of [...'RUN'].entries())memory.write(0xe100+i,c.charCodeAt(0));memory.write(0xe103,0);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.beforeRun),`${row.lines.join(" | ")}: RUN input RAM`);
  let stubs=0,comparisons=0,printed=[];
  let state;try{state=runBasicSource(memory,{a:0x55,f:0,bc:0x1234,de:0xe400,sp:0xf000},{bufferAddress:0xe100,onBios(pc,s,memory){
   if(pc===0x014a){s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;s.a=0;s.f=0x44;return s;} if(pc===0x0018){printed.push(s.a);s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;}
   if(pc===0x0020){const sub=(a,b)=>{const d=a-b,v=d&255;return[v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);comparisons++;}
   else if(pc===0x00ba)stubs++;
   else throw Error('Unexpected BIOS');
   s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
  }});}catch(error){if(!error.state)throw error;state=error.state;}
  for(const [index,ev] of row.events.entries()){
    const entry={...state};delete entry.iff1;delete entry.iff2;assert.deepEqual(entry,ev.entry,`BIOS ${index} entry`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(ev.entryRAM),`BIOS ${index} entry RAM`);if([0x0099,0x0150,0x0153,0x00f6,0x00f9,0x0020].includes(ev.entry.pc)){
      state=ev.entry.pc===0x0099?startBiosMusic(memory,state):[0x0150,0x0153].includes(ev.entry.pc)?getBiosPlayVoicePointer(memory,state):ev.entry.pc===0x0020?executeDcompr(memory,state):stepBiosPlayQueue(memory,state);const actual={...state};delete actual.iff1;delete actual.iff2;assert.deepEqual(actual,ev.exit,`BIOS ${index} exit`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(ev.exitRAM),`BIOS ${index} exit RAM`);
    }else{memory.buffer(0xc000,0x4000).set(ev.exitRAM);state={...state,...ev.exit};}
    state=continueBasicExpression(memory,state,{stopAt:[0x0099,0x0150,0x0153,0x00f6,0x00f9,0x0020,0x00ba,0x014a,0x0018,0x0028,0x4055,0x406f,0x7304]});
    while(state.pc===0x00ba){stubs++;state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;state=continueBasicExpression(memory,state,{stopAt:[0x0099,0x0150,0x0153,0x00f6,0x00f9,0x0020,0x00ba,0x014a,0x0018,0x0028,0x4055,0x406f,0x7304]});}
  }
  assert.equal(state.pc,0x7304);
  assert.ok(row.events.some(e=>e.entry.pc===0x0099),'STRTMS was called');
  assert.ok(row.events.some(e=>e.entry.pc===0x00f9&&e.entryRAM.slice(0x3975,0x3af5).some((b,i)=>b!==e.exitRAM[0x3975+i])), 'native PUTQ must change an INITIO voice queue');assert.equal(stubs,row.stubs);assert.deepEqual(printed,row.printed);assert.equal(printed.length,0);delete state.iff1;delete state.iff2;assert.deepEqual(state,row.runRegs,`${row.lines.join(" | ")}: RUN regs`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.afterRun),`${row.lines.join(" | ")}: RUN RAM`);
  memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
  assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.irq.before),'IRQ starts with BASIC-produced queues');
  const psg=new PsgRegisters();for(let i=0;i<16;i++){psg.write(0xa0,i);psg.write(0xa1,0);}psg.write(0xa0,0);
  const irqState=executeBiosPlayInterrupt(memory,{pc:0x0c73,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe200,a:0xaa,f:0x55},psg);
  delete irqState.iff1;delete irqState.iff2;
  assert.deepEqual(irqState,row.irq.regs,'PLAY IRQ registers');
  assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.irq.after),'PLAY IRQ RAM');
  assert.deepEqual(Array.from(psg.registers),row.irq.psg,'PLAY IRQ PSG registers');
  assert.equal(psg.selected,row.irq.selected,'PLAY IRQ selected PSG register');
  for(let channel=0;channel<3;channel++){const index=0xfb41+channel*37-0xc000;assert.notEqual(row.irq.before[index],row.irq.after[index],`PLAY IRQ advanced voice ${channel}`);}
  assert.ok(row.irq.psg.some(value=>value!==0),'PLAY IRQ wrote at least one nonzero PSG register');

 }
 console.log(`ROM BASIC source runtime API: source PLAY → text RUN → IRQ dispatcher → PSG: ${rows.length} cases matched, registers and 16 KiB RAM; ISFLIO/ISCNTC stubbed; queue location preselected; INITIO modeled in JS; GETVCP/GETVC2/LFTQ/PUTQ/DCOMPR/STRTMS modeled in JS; IRQ is invoked explicitly, not scheduled; no audio waveform`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
