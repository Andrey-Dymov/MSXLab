import { stepBiosPlayPacketBody } from '../../src/core/bios-play-packet-body.mjs';
import { stepBiosPlayVoiceEnd } from '../../src/core/bios-play-voice-end.mjs';
import { executeBiosPsgWrite } from '../../src/core/bios-psg-write.mjs';
import { readBiosPlayQueue } from '../../src/core/bios-play-queue-read.mjs';
import { stepBiosPlayPacketStart } from '../../src/core/bios-play-packet-start.mjs';
import { stepBiosPlayVoiceTick } from '../../src/core/bios-play-voice-tick.mjs';
import { startBiosMusic } from '../../src/core/bios-start-music.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
import { stepBiosPlayQueue } from '../../src/core/bios-play-queue.mjs';
import { getBiosPlayVoicePointer } from '../../src/core/bios-play-voice-pointer.mjs';
import assert from 'node:assert/strict';
import { runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';
import { createMsxMusic } from '../../src/experiments/application-basic/port6502/msx-music.mjs';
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
  for(const [lines,expectedValue] of [[["10 A$=\"C\"", "20 PLAY \"XA$;\"", "30 END"], "X alone"], [["10 A$=\"C\"", "20 PLAY \"XA$;D\"", "30 END"], "X then D"], [["10 A$=\"C\":B$=\"D\"", "20 PLAY \"XA$;XB$;\"", "30 END"], "two X"], [["10 A$=\"XB$;C\":B$=\"D\"", "20 PLAY \"XA$;E\"", "30 END"], "nested plus"], [["10 PLAY \"XZ$;\"", "20 END"], "uninitialized X"], [["10 A$=\"C\"", "20 PLAY \"XA$\"", "30 END"], "X no semicolon"], [["10 A%=8", "20 PLAY \"L=A%;C\"", "30 END"], "numeric then C"], [["10 A=8", "20 PLAY \"L=A\"", "30 END"], "numeric no semicolon"], [["10 A(1)=8", "20 PLAY \"L=A(1);C\"", "30 END"], "numeric array"], [["10 A$=\"O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1O1\"", "20 PLAY \"XA$;XA$;\"", "30 END"], "long expansion"], [["10 A(2)=8:I=1", "20 PLAY \"L=A(I+1);C\"", "30 PRINT 7:END"], "numeric computed index"], [["10 A(1,2)=8", "20 PLAY \"L=A(1,2);C\"", "30 PRINT 7:END"], "numeric 2d"], [["10 A=7", "20 PLAY \"L=A+1;C\"", "30 PRINT 7:END"], "numeric suffix ignored"], [["10 A(1)=8", "20 PLAY \"L=A(1)+1;C\"", "30 PRINT 7:END"], "array suffix ignored"], [["10 A$(1)=\"D\"", "20 PLAY \"XA$(1);C\"", "30 PRINT 7:END"], "string array"], [["10 A$(2)=\"D\":I=1", "20 PLAY \"XA$(I+1);C\"", "30 PRINT 7:END"], "string calculated"], [["10 A(2)=8:I=2", "20 PLAY \"L=A(I);C\"", "30 PRINT 7:END"], "numeric variable index"], [["10 A$(2)=\"D\":I=2", "20 PLAY \"XA$(I);C\"", "30 PRINT 7:END"], "string variable index"], [["10 A(1)=8:B(2)=3", "20 PLAY \"L=A(1)+B(2);C\"", "30 PRINT 7:END"], "array with trailing expression"], [["10 A$(1)=\"D\"", "20 PLAY \"XA$(1)+FOO;C\"", "30 PRINT 7:END"], "X with ignored tail"], [["10 A(2)=8:B(1)=2", "20 PLAY \"L=A(B(1));C\"", "30 PRINT 7:END"], "nested indices"], [["10 A(1)=8", "20 PLAY \"L=A(1.9);C\"", "30 PRINT 7:END"], "fractional index"]])for(const flags of [0]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};const readword=p=>bus.read(p)|(bus.read(p+1)<<8);
   for(const hook of [0xffc5,0xff4d,0xff48,0xff20,0xff25,0xff2a,0xff2f,0xff34,0xff11,0xff16,0xff1b,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xff3e,0xff43,0xff66,0xff6b,0xff70,0xffa2,0xfef8,0xff9d,0xfee9,0xff52])bus.write(hook,0xc9);
   
   // Synthetic empty BIOS queues: read/write/count=0, mask=127, separate 128-byte buffers.
   word(0xf3f3,0xf959);
   for(let p=0xfb3f;p<0xfbb0;p++)bus.write(p,0);
   for(let channel=0;channel<3;channel++){const v=0xfb41+channel*37+15;for(const [i,b] of [4,4,120,136,255,0].entries())bus.write(v+i,b);}
   for(let channel=0;channel<3;channel++){const q=0xf959+channel*6;bus.write(q,0);bus.write(q+1,0);bus.write(q+2,0);bus.write(q+3,127);word(q+4,0xf975+channel*128);for(let n=0;n<128;n++)bus.write(0xf975+channel*128+n,0);}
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
   const dispatchRegs=regs(),dispatchRAM=snapshot();let stubs=0,printed=[],events=[],failure=null;cycles=0;
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(([0x0099,0x0150,0x0153,0x00f6,0x00f9].includes(pc)||(pc===0x0020&&ret===0x76e7))){
const entry=regs(),entryRAM=snapshot();let n=0;do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&n++<1000000);if(n>=1000000)throw Error(`BIOS timeout at ${pc.toString(16)}`);events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;}if(pc===0x7304&&ret===0x6417)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)printed.push(cpu.eval('A'));cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275,0x475a].includes(pc)){failure=pc;break;}}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   const afterRun=snapshot();
   results.push({label:expectedValue,linesText:lines.join('\n'),failure,printed,packets:events.filter(e=>e.entry.pc===0x00f9).map(e=>({a:e.entry.a,bc:e.entry.bc,de:e.entry.de,hl:e.entry.hl})),state:Array.from({length:6},(_,j)=>bus.read(0xfb50+j))});
  }return results;
 },{expected:Array.from(rom)});
 const find=label=>rows.find(r=>r.label===label);
 const packets=label=>find(label).packets.filter(p=>p.a===0).map(p=>p.de&255);
 for(const name of ['X alone','X then D','two X','nested plus','uninitialized X','numeric then C','numeric array','long expansion']) assert.equal(find(name).failure,null,`${name} accepted by MSX ROM`);
 for(const name of ['X no semicolon','numeric no semicolon']) assert.notEqual(find(name).failure,null,`${name} rejected by MSX ROM`);
 assert.deepEqual(packets('X then D'),packets('two X'),'ROM resumes after ; and after multiple macro calls');
 assert.equal(packets('nested plus').length,16,'ROM queues three notes after nested expansions');
 assert.equal(packets('uninitialized X').length,1,'ROM treats an unset string as empty');
 assert.equal(find('numeric then C').state[1],8); assert.equal(find('numeric array').state[1],8);
 assert.equal(find('long expansion').state[0],1,'ROM accepts over 255 characters across separate strings');
 for (const [label,length] of [['numeric variable index',8],['numeric 2d',8],['numeric suffix ignored',7],['array suffix ignored',8],['string array',4],['string variable index',4],['array with trailing expression',8],['X with ignored tail',4],['nested indices',8],['fractional index',8]]) {
   const row=find(label); assert.equal(row.failure,null,`${label}: ROM success`);
   assert.equal(row.state[1],length,`${label}: ROM length`);
   assert.equal(String.fromCharCode(...row.printed).replace(/\r\n/g,'\n'),' 7 \n',`${label}: ROM continues after PLAY`);
   let notes; const output=runApplicationBasic(row.linesText,{playMusic:e=>notes=e});
   assert.equal(output,' 7 \n',`${label}: JS continues after PLAY`);
   assert.equal(notes[0].duration,Math.max(5,Math.floor(12000/120/length))/50,`${label}: JS length`);
 }
 for (const label of ['numeric computed index','string calculated']) {
   const row=find(label); assert.equal(row.failure,0x4055,`${label}: ROM syntax error`);
   assert.match(runApplicationBasic(row.linesText),/SN ERROR/,`${label}: JS syntax error`);
 }
 const values={'A$':'XB$;C','B$':'D'};
 const nested=createMsxMusic({resolveVariable:n=>values[n]}).play(['XA$;E']);
 assert.equal(nested.length,3); assert.ok(nested[0].frequency>nested[1].frequency && nested[2].frequency>nested[0].frequency);
 const long=createMsxMusic({resolveVariable:()=> 'O1'.repeat(100)}).play(['XA$;XA$;A']);
 assert.equal(long[0].frequency,112005/2034);
 console.log(`MSX PLAY macros: ${rows.length} ROM runs: nesting, ;, arrays and expansion length checked`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
