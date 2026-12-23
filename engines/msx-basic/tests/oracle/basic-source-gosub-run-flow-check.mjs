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
import { stepBasicReturn } from '../../src/rom/basic-return.mjs';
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
  for(const [lines,expectedValue] of [[['30 A%=2:RETURN','10 GOSUB 30','20 A%=A%+1:END'],3],[['90 A%=4:RETURN','10 GOSUB 90','20 A%=A%+1:END'],5]])for(const flags of [0,0x55]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};const readword=p=>bus.read(p)|(bus.read(p+1)<<8);
   for(const hook of [0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xffa2,0xfef8])bus.write(hook,0xc9);
   
   bus.write(0xf6aa,0);bus.write(0xf6a9,0);word(0xf6af,0xa5a5);bus.write(0xf415,0);bus.write(0xf87c,1);bus.write(0xf85f,0);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf676,0xe200);word(0xe200,0);word(0xf6c2,0xe202);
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
   const dispatchRegs=regs(),dispatchRAM=snapshot();let stubs=0;cycles=0;
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(pc===0x7304&&ret===0x6417)break;if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275].includes(pc))throw Error(`BASIC error ${lines.join(" | ")} at ${pc.toString(16)}`);}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   results.push({lines,inputs,expectedValue,flags,before,varBase,beforeRun,biosEntry,biosEntryRAM,dispatchRegs,dispatchRAM,afterRun:snapshot(),runRegs:regs(),stubs});
  }return results;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
  for(const entry of row.inputs){memory.write(0xf000,0x23);memory.write(0xf001,0xc1);memory.write(0xe0ff,0);for(const [i,c] of [...entry.text].entries())memory.write(0xe100+i,c.charCodeAt(0));memory.write(0xe100+entry.text.length,0);
   assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(entry.beforeInput),`${entry.text}: before input RAM`);
   const input=processBasicInputLine(memory,{pc:0x4173,a:0x55,f:row.flags,bc:0x1234,hl:0xe0ff,de:0x5678,sp:0xf000});assert.deepEqual(input,entry.afterInputRegs,`${entry.text}: input regs`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(entry.afterInput),`${entry.text}: input RAM`);
  }
  memory.write(0xf662,1);memory.write(0xf6a5,0);memory.write(0xf7b7,0);memory.write(0xfbd8,0);memory.write(0xf7c4,0);memory.write(0xf000,1);memory.write(0xf001,0x46);memory.write(0xe0ff,0);for(const [i,c] of [...'RUN'].entries())memory.write(0xe100+i,c.charCodeAt(0));memory.write(0xe103,0);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.beforeRun),`${row.lines.join(" | ")}: RUN input RAM`);
  let state=processBasicInputLineToDirectBios(memory,{pc:0x4173,a:0x55,f:0,bc:0x1234,hl:0xe0ff,de:0xe400,sp:0xf000});assert.deepEqual(state,row.biosEntry,`${row.lines.join(" | ")}: ISFLIO entry`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.biosEntryRAM),`${row.lines.join(" | ")}: ISFLIO RAM`);
  state.pc=memory.read(state.sp)|(memory.read(state.sp+1)<<8);state.sp=(state.sp+2)&65535;state.a=0;state.f=0x44;
  state=dispatchBasicDirectInput(memory,state);state=continueBasicExpression(memory,state,{stopAt:[0x479e]});assert.deepEqual(state,row.dispatchRegs,`${row.lines.join(" | ")}: RUN dispatch regs`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.dispatchRAM),`${row.lines.join(" | ")}: RUN dispatch RAM`);
  let stubs=0,gosubs=0,returns=0,comparisons=0;for(let i=0;i<64;i++){state=continueBasicExpression(memory,state,{stopAt:[0x00ba,0x0020,0x47b2,0x4821,0x4055,0x406f,0x6275,0x7304]});if(state.pc===0x47b2){gosubs++;state=stepBasicRunGosubStart(memory,state);continue;}if(state.pc===0x4821){returns++;state=stepBasicReturn(memory,state);continue;}if(state.pc===0x0020){const sub=(a,b)=>{const d=a-b,v=d&255;return[v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};[state.a,state.f]=sub(state.hl>>>8,state.de>>>8);if(state.a===0)[state.a,state.f]=sub(state.hl&255,state.de&255);state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;comparisons++;continue;}if(state.pc===0x7304){const ret=memory.read(state.sp)|(memory.read(state.sp+1)<<8);if(ret===0x6417)break;}if(state.pc===0x00ba){state.pc=memory.read(state.sp)|(memory.read(state.sp+1)<<8);state.sp=(state.sp+2)&65535;stubs++;continue;}throw Error(`Unexpected boundary ${state.pc.toString(16)}`);}
  assert.equal(state.pc,0x7304);assert.equal(gosubs,1);assert.equal(returns,1);assert.ok(comparisons>0);assert.equal(stubs,row.stubs);assert.equal(memory.read(row.varBase+3)|(memory.read(row.varBase+4)<<8),row.expectedValue);delete state.iff1;delete state.iff2;assert.deepEqual(state,row.runRegs,`${row.lines.join(" | ")}: RUN regs`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.afterRun),`${row.lines.join(" | ")}: RUN RAM`);
 }
 console.log(`ROM BASIC out-of-order source lines → text RUN → GOSUB/RETURN: ${rows.length} cases matched, registers and 16 KiB RAM; ISFLIO/ISCNTC stubbed, DCOMPR modeled in JS, stops before output cleanup`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
