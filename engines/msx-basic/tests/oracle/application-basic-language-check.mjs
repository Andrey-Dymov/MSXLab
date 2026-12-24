import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
import assert from 'node:assert/strict';
import { runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';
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
  for(const [lines,expectedValue] of [[["10 PRINT VAL(\"&HFF\");VAL(\"&B1010\")", "20 END"], " 255  10 "], [["10 A=12:B=34:SWAP A,B", "20 PRINT A;B", "30 END"], " 34  12 "], [["10 A$=\"A'B\":PRINT A$ ' ignored", "20 END"], "A'B"], [["10 IF 0 THEN PRINT 1 ELSE PRINT 2", "20 END"], " 2 "], [["10 GOSUB 100", "20 PRINT 99:END", "100 RETURN 200", "200 PRINT 42:END"], " 42 "], [["10 PRINT &H8000; &HFFFF; &H7FFF", "20 END"], "-32768 -1  32767 "], [["10 PRINT VAL(\"  -1.5E2X\");VAL(\"foo\")", "20 END"], "-150  0 "], [["10 PRINT VAL(\"1 2\");VAL(\" &H FF \")", "20 END"], " 12  0 "], [["10 IF 1 THEN IF 0 THEN PRINT 1 ELSE PRINT 2 ELSE PRINT 3", "20 END"], " 2 "], [["10 FOR I=3 TO 1 STEP -1:PRINT I;:NEXT I", "20 PRINT:END"], " 3  2  1 "], [["10 FOR I=1 TO 5 STEP 2:PRINT I;:NEXT I", "20 PRINT:END"], " 1  3  5 "], [["10 DIM A(1,2):A(1,2)=42:PRINT A(1,2)", "20 END"], " 42 "], [["10 DATA 1,\"2\",&HFF:READ A,B$,C:PRINT A;B$;C", "20 END"], " 1 2 255 "], [["10 PRINT 0 AND -1;32767 AND -1;NOT 0", "20 END"], " 0  32767 -1 "], [["10 FOR I=2 TO 1:PRINT I;:NEXT I", "20 PRINT:END"], " 2 "], [["10 PRINT 1/3", "20 END"], " .33333333333333 "], [["10 PRINT 2/7", "20 END"], " .28571428571429 "], [["10 PRINT -2/7", "20 END"], "-.28571428571429 "], [["10 PRINT 1.23456789012345", "20 END"], " 1.2345678901235 "], [["10 PRINT 10000000000000", "20 END"], " 10000000000000 "], [["10 PRINT 123456789012345", "20 END"], " 1.2345678901235E+14 "], [["10 PRINT 1E+20", "20 END"], " 1E+20 "], [["10 PRINT 1E-4", "20 END"], " 1E-04 "], [["10 PRINT 1E4", "20 END"], " 10000 "], [["10 PRINT 1.4 AND 3;1.5 AND 3;1.6 AND 3", "20 END"], " 1  1  1 "], [["10 PRINT 2.5 AND 7;3.5 AND 7", "20 END"], " 2  3 "], [["10 PRINT -1.5 AND 7;-2.5 AND 7", "20 END"], " 7  6 "], [["10 A%=1.5:B%=2.5:PRINT A%;B%", "20 END"], " 1  2 "], [["10 DIM A(2):A(1.6)=42:PRINT A(1);A(2)", "20 END"], " 42  0 "], [["10 PRINT 32767 AND -1", "20 END"], " 32767 "], [["10 PRINT VAL(\"-.5xyz\")", "20 END"], "-.5 "], [["10 PRINT VAL(\"12,5\")", "20 END"], " 12 "], [["10 PRINT VAL(\"2E+2X\")", "20 END"], " 200 "], [["10 PRINT VAL(\"1.2.3\")", "20 END"], " 1.2 "], [["10 PRINT VAL(\"+1 2\")", "20 END"], " 12 "], [["10 PRINT VAL(\"&H7FFF\")", "20 END"], " 32767 "], [["10 PRINT VAL(\"&B1002\")", "20 END"], " 4 "], [["10 PRINT VAL(\"&H1AHello\")", "20 END"], " 26 "]])for(const flags of [0]){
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
   const dispatchRegs=regs(),dispatchRAM=snapshot();let stubs=0,printed=[];cycles=0;
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(pc===0x7304&&ret===0x6417)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)printed.push(cpu.eval('A'));cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275].includes(pc))throw Error(`BASIC error ${lines.join(" | ")} at ${pc.toString(16)}`);}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   results.push({lines,inputs,expectedValue,flags,before,varBase,beforeRun,biosEntry,biosEntryRAM,dispatchRegs,dispatchRAM,afterRun:snapshot(),runRegs:regs(),stubs,printed});
  }return results;
 },{expected:Array.from(rom)});
 for (const row of rows) {
   const expected=row.expectedValue+'\n';
   assert.equal(String.fromCharCode(...row.printed).replace(/\r\n/g,'\n'),expected,`ROM ${row.lines.join(' | ')}`);
   assert.equal(runApplicationBasic(row.lines.join('\n')),expected,`JS ${row.lines.join(' | ')}`);
 }
 console.log(`MSX ROM vs experimental BASIC: ${rows.length} BASIC programs matched output`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
