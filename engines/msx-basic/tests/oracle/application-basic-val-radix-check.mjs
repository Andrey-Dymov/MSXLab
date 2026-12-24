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
  for(const [lines,expectedValue] of [[["10 PRINT &H0;&H7FFF;&H8000;&HFFFF", "20 END"], " 0  32767 -32768 -1 "], [["10 PRINT &B0;&B1111;&B1000000000000000;&B1111111111111111", "20 END"], " 0  15 -32768 -1 "], [["10 PRINT VAL(\"&H7FFF\");VAL(\"&H8000\");VAL(\"&HFFFF\")", "20 END"], " 32767 -32768 -1 "], [["10 PRINT VAL(\"&B1000000000000000\");VAL(\"&B1111111111111111\")", "20 END"], "-32768 -1 "], [["10 PRINT VAL(\"123ABC\");VAL(\"1 2.3 4X\");VAL(\"  -1 2\")", "20 END"], " 123  12.34 -12 "], [["10 PRINT VAL(\".5ABC\");VAL(\"&HFFXX\");VAL(\"&B10102\")", "20 END"], " .5  255  10 "], [["10 PRINT \"X:Y'Z\"' PRINT \"BAD\"", "20 END"], "X:Y'Z"], [["10 A=1' :PRINT \"BAD\"", "20 PRINT A", "30 END"], " 1 "], [["10 PRINT &H0001;&H0000;&B000001", "20 END"], " 1  0  1 "], [["10 PRINT VAL(\"1D2\")", "20 END"], " 100 "], [["10 PRINT VAL(\"1d2\")", "20 END"], " 100 "], [["10 PRINT VAL(\"-.5D2\")", "20 END"], "-50 "], [["10 PRINT VAL(\"1D-2\")", "20 END"], " .01 "], [["10 PRINT VAL(\"2D+3\")", "20 END"], " 2000 "], [["10 PRINT VAL(\"1D\")", "20 END"], " 1 "], [["10 PRINT VAL(\"1D+X\")", "20 END"], " 1 "], [["10 PRINT VAL(\"&H10000\")", "20 END"], "!ERR6"], [["10 PRINT VAL(\"&B10000000000000000\")", "20 END"], "!ERR6"], [["10 PRINT VAL(\"INF\")", "20 END"], " 0 "], [["10 PRINT VAL(\"NAN\")", "20 END"], " 0 "], [["10 PRINT VAL(\"0x10\")", "20 END"], " 0 "], [["10 PRINT VAL(\"0XFF\")", "20 END"], " 0 "], [["10 PRINT VAL(\"infinity\")", "20 END"], " 0 "], [["10 PRINT VAL(\"  +0x2\")", "20 END"], " 0 "]])for(const flags of [0]){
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
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(pc===0x7304&&ret===0x6417)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)printed.push(cpu.eval('A'));cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275].includes(pc))break;}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   results.push({lines,inputs,expectedValue,flags,before,varBase,beforeRun,biosEntry,biosEntryRAM,dispatchRegs,dispatchRAM,afterRun:snapshot(),runRegs:regs(),stubs,printed});
  }return results;
 },{expected:Array.from(rom)});
 for (const row of rows) {
   const observed=String.fromCharCode(...row.printed).replace(/\r\n/g,'\n');
   const actual=runApplicationBasic(row.lines.join('\n'));
   if(row.expectedValue==='!ERR6') {
     assert.equal(row.runRegs.pc,0x406f,`ROM overflow entry ${row.lines[0]}`);
     assert.equal(row.runRegs.de&255,6,`ROM overflow code ${row.lines[0]}`);
     assert.match(actual,/Overflow/,`JS overflow ${row.lines[0]}`);
   } else {
     assert.equal(observed,row.expectedValue+'\n', `ROM ${row.lines[0]}`);
     assert.equal(actual,observed,`JS ${row.lines[0]}`);
   }
 }
 console.log(`Radix, VAL and apostrophe: ${rows.length} ROM cases match output or error category`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
