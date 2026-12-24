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
  for(const [lines,expectedValue] of [[["10 PLAY \"O4E#\"", "20 END"], "O4E#"], [["10 PLAY \"O4F\"", "20 END"], "O4F"], [["10 PLAY \"O4F-\"", "20 END"], "O4F-"], [["10 PLAY \"O4E\"", "20 END"], "O4E"], [["10 PLAY \"O4B#\"", "20 END"], "O4B#"], [["10 PLAY \"O4C\"", "20 END"], "O4C"], [["10 PLAY \"O4C-\"", "20 END"], "O4C-"], [["10 PLAY \"O4B\"", "20 END"], "O4B"], [["10 PLAY \"N0\"", "20 END"], "N0"], [["10 PLAY \"T240N0\"", "20 END"], "T240N0"], [["10 PLAY \"T32N0..\"", "20 END"], "T32N0.."], [["10 PLAY \"T240R64\"", "20 END"], "T240R64"], [["10 PLAY \"T240T\"", "20 END"], "T240T"], [["10 PLAY \"O5O\"", "20 END"], "O5O"], [["10 PLAY \"L16L\"", "20 END"], "L16L"], [["10 PLAY \"V12V\"", "20 END"], "V12V"], [["10 PLAY \"S5S\"", "20 END"], "S5S"], [["10 PLAY \"M10000M\"", "20 END"], "M10000M"], [["10 PLAY \"M10000C\"", "20 END"], "M10000C"], [["10 PLAY \"S0M10000C\"", "20 END"], "S0M10000C"], [["10 PLAY \"C4\"", "20 END"], "C4"], [["10 PLAY \"C4.\"", "20 END"], "C4."], [["10 PLAY \"C4..\"", "20 END"], "C4.."], [["10 PLAY \"T240C4\"", "20 END"], "T240C4"], [["10 PLAY \"T32N0.\"", "20 END"], "T32N0."], [["10 PLAY \"T38N0...\"", "20 END"], "T38N0..."], [["10 PLAY \"T50N0...\"", "20 END"], "T50N0..."]])for(const flags of [0]){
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
   const dispatchRegs=regs(),dispatchRAM=snapshot();let stubs=0,printed=[],events=[];cycles=0;
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(([0x0099,0x0150,0x0153,0x00f6,0x00f9].includes(pc)||(pc===0x0020&&ret===0x76e7))){
const entry=regs(),entryRAM=snapshot();let n=0;do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&n++<1000000);if(n>=1000000)throw Error(`BIOS timeout at ${pc.toString(16)}`);events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;}if(pc===0x7304&&ret===0x6417)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)printed.push(cpu.eval('A'));cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275].includes(pc))throw Error(`BASIC error ${lines.join(" | ")} at ${pc.toString(16)}`);}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   const afterRun=snapshot();
   results.push({label:expectedValue,packets:events.filter(e=>e.entry.pc===0x00f9).map(e=>({a:e.entry.a,bc:e.entry.bc,de:e.entry.de,hl:e.entry.hl})),state:Array.from({length:6},(_,j)=>bus.read(0xfb50+j))});
  }return results;
 },{expected:Array.from(rom)});
 const find=label=>rows.find(r=>r.label===label);
 const bytes=label=>find(label).packets.filter(p=>p.a===0).map(p=>p.de&255);
 for(const [a,b] of [['O4E#','O4F'],['O4F-','O4E'],['O4B#','O4C'],['O4C-','O4B']]) {
   assert.deepEqual(bytes(a),bytes(b),`${a} vs ${b}: ROM queue`);
   assert.equal(createMsxMusic().play([a])[0].frequency,createMsxMusic().play([b])[0].frequency,`${a} vs ${b}: JS pitch`);
 }
 for(const [label,ticks] of [['N0',5],['T240N0',5],['T32N0..',7],['T240R64',5],['T32N0.',6],['T38N0...',8],['T50N0...',6]]) {
   assert.equal(bytes(label)[1],ticks,`${label}: ROM duration`);
   assert.equal(createMsxMusic().play([`${label}A`])[0].start,ticks/50,`${label}: JS duration`);
 }
 for(const [label,ticks] of [['C4',25],['C4.',38],['C4..',44],['T240C4',12]]) {
   assert.equal(bytes(label)[1],ticks,`${label}: ROM duration`);
   assert.equal(createMsxMusic().play([label])[0].duration,ticks/50,`${label}: JS duration`);
 }
 for(const [label,index,value] of [['T240T',2,120],['O5O',0,4],['L16L',1,4],['V12V',3,8],['S5S',3,17],['M10000M',4,255]]) assert.equal(find(label).state[index],value,`${label}: ROM state`);
 assert.equal(find('M10000C').state[3]&0x1f,8);
 assert.equal(find('S0M10000C').state[3]&0x1f,16);
 console.log(`MSX PLAY: ${rows.length} ROM runs: pitch aliases, minimum pause and parameter defaults verified`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
