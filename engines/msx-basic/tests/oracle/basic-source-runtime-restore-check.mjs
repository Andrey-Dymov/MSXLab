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
import { getValueType } from '../../src/rom/value-type.mjs';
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
  for(const [lines,expectedValue] of [[['10 DATA "A","B"','20 READ A$,B$','30 RESTORE','40 READ C$','50 PRINT A$;B$;C$','60 END'],'ABA'],[['10 DATA "A"','20 DATA "B"','30 READ A$,B$','40 RESTORE 20','50 READ C$','60 PRINT A$;B$;C$','70 END'],'ABB'],[['10 DATA "A"','20 DATA "B"','30 READ A$','40 RESTORE 10','50 READ B$','60 PRINT A$;B$','70 END'],'AA'],[['10 DATA 1,2','20 READ A,B','30 RESTORE','40 READ C','50 PRINT A;B;C','60 END'],' 1  2  1 '],[['10 DATA 3','20 DATA 4','30 READ A,B','40 RESTORE 20','50 READ C','60 PRINT A;B;C','70 END'],' 3  4  4 '],[['10 DATA 1.5,2.25','20 READ A,B','30 RESTORE','40 READ C','50 PRINT A;B;C','60 END'],' 1.5  2.25  1.5 '],[['10 DATA -1.5,1.5E-3','20 READ A,B','30 RESTORE','40 READ C','50 PRINT A;B;C','60 END'],'-1.5  1.5E-03 -1.5 ']])for(const flags of [0,0x55]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};const readword=p=>bus.read(p)|(bus.read(p+1)<<8);
   for(const hook of [0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xffa2,0xfef8,0xff9d,0xfee9,0xff52])bus.write(hook,0xc9);
   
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
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(pc===0x7304&&ret===0x6417)break;if(pc===0x0028&&ret===0x4bd8){const entry=regs(),entryRAM=snapshot();let n=0;do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&n++<100000);if(n>=100000)throw Error('GETYPR timeout');events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;}if(pc===0x0018||pc===0x014a){if(pc===0x0018)printed.push(cpu.eval('A'));cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275].includes(pc))throw Error(`BASIC error ${lines.join(" | ")} at ${pc.toString(16)}`);}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   results.push({lines,inputs,expectedValue,flags,before,varBase,beforeRun,biosEntry,biosEntryRAM,dispatchRegs,dispatchRAM,afterRun:snapshot(),runRegs:regs(),stubs,printed,events});
  }return results;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
  for(const entry of row.inputs){memory.write(0xf000,0x23);memory.write(0xf001,0xc1);memory.write(0xe0ff,0);for(const [i,c] of [...entry.text].entries())memory.write(0xe100+i,c.charCodeAt(0));memory.write(0xe100+entry.text.length,0);
   assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(entry.beforeInput),`${entry.text}: before input RAM`);
   const input=loadBasicSourceLine(memory,entry.text,{a:0x55,f:row.flags,bc:0x1234,de:0x5678,sp:0xf000},{bufferAddress:0xe100});assert.deepEqual(input,entry.afterInputRegs,`${entry.text}: input regs`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(entry.afterInput),`${entry.text}: input RAM`);
  }
  memory.write(0xf662,1);memory.write(0xf6a5,0);memory.write(0xf7b7,0);memory.write(0xfbd8,0);memory.write(0xf7c4,0);memory.write(0xf000,1);memory.write(0xf001,0x46);memory.write(0xe0ff,0);for(const [i,c] of [...'RUN'].entries())memory.write(0xe100+i,c.charCodeAt(0));memory.write(0xe103,0);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.beforeRun),`${row.lines.join(" | ")}: RUN input RAM`);
  let stubs=0,comparisons=0,printed=[],eventIndex=0;
  let state=runBasicSource(memory,{a:0x55,f:0,bc:0x1234,de:0xe400,sp:0xf000},{bufferAddress:0xe100,onBios(pc,s,memory){
   if(pc===0x0028){const ev=row.events[eventIndex++];const copy={...s};delete copy.iff1;delete copy.iff2;assert.deepEqual(copy,ev.entry,'GETYPR entry');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(ev.entryRAM),'GETYPR entry RAM');Object.assign(s,getValueType(memory));s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;const result={...s};delete result.iff1;delete result.iff2;assert.deepEqual(result,ev.exit,'GETYPR exit');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(ev.exitRAM),'GETYPR exit RAM');return s;}
   if(pc===0x014a){s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;s.a=0;s.f=0x44;return s;} if(pc===0x0018){printed.push(s.a);s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;}
   if(pc===0x0020){const sub=(a,b)=>{const d=a-b,v=d&255;return[v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);comparisons++;}
   else if(pc===0x00ba)stubs++;
   else throw Error('Unexpected BIOS '+pc.toString(16)+' sp '+s.sp.toString(16)+' ret '+(memory.read(s.sp)|(memory.read(s.sp+1)<<8)).toString(16));
   s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return s;
  }});
  assert.equal(state.pc,0x7304);assert.equal(eventIndex,row.events.length);assert.ok(eventIndex>0);assert.equal(stubs,row.stubs);assert.deepEqual(printed,row.printed);assert.equal(String.fromCharCode(...printed),row.expectedValue+'\r\n');delete state.iff1;delete state.iff2;assert.deepEqual(state,row.runRegs,`${row.lines.join(" | ")}: RUN regs`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.afterRun),`${row.lines.join(" | ")}: RUN RAM`);
 }
 console.log(`ROM BASIC source runtime API: source DATA/READ RESTORE → text RUN → BIOS output: ${rows.length} cases matched, registers and 16 KiB RAM; OUTDO/ISFLIO/ISCNTC stubbed; GETYPR modeled in JS; stops before output cleanup, real screen not tested`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
