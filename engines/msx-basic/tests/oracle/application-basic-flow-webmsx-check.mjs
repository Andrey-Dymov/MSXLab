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
  for(const [lines,expectedValue] of [[["10 DIM A(1):A(0)=3:A(1)=8:SWAP A(0),A(1):PRINT A(0);A(1)", "20 END"], " 8  3 "], [["10 A$=\"ABC\":B$=\"XYZ\":SWAP A$,B$:PRINT A$;B$", "20 END"], "XYZABC"], [["10 A=7:SWAP A,A:PRINT A", "20 END"], " 7 "], [["10 IF 1 THEN PRINT 1:PRINT 2 ELSE PRINT 3", "20 END"], " 1 \n 2 "], [["10 IF 0 THEN PRINT 1:PRINT 2 ELSE PRINT 3:PRINT 4", "20 END"], " 3 \n 4 "], [["10 IF 1 THEN IF 0 THEN PRINT 1 ELSE PRINT 2 ELSE PRINT 3", "20 END"], " 2 "], [["10 IF 0 THEN IF 1 THEN PRINT 1 ELSE PRINT 2 ELSE PRINT 3", "20 END"], " 3 "], [["10 IF 0 THEN PRINT \"ELSE\" ELSE PRINT \"OK\"", "20 END"], "OK"], [["0 IF A=1 THEN PRINT \"ZERO\":END", "10 A=1:GOSUB 100:PRINT \"WRONG\":END", "100 RETURN 0"], "ZERO"], [["10 RESTORE 21:READ A:PRINT A:END", "20 DATA 11", "30 DATA 22"], {"error": 8}], [["10 RESTORE 10:READ A,B:PRINT A;B:END", "20 DATA 11:DATA 22"], " 11  22 "], [["10 RESTORE 20:READ A:PRINT A:END", "20 REM NO DATA HERE", "30 DATA 22"], " 22 "], [["0 DATA 42", "10 RESTORE 0:READ A:PRINT A:END"], " 42 "], [["10 GOSUB 100:PRINT 1:END", "100 FOR I=1 TO 5:RETURN 200", "200 PRINT 2:END"], " 2 "]])for(const flags of [0]){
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
   const dispatchRegs=regs(),dispatchRAM=snapshot();let stubs=0,printed=[],error=null;cycles=0;
   while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC'),sp=cpu.eval('SP'),ret=readword(sp);if(pc===0x7304&&ret===0x6417)break;if(pc===0x0018||pc===0x014a){if(pc===0x0018)printed.push(cpu.eval('A'));cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; ${pc===0x014a?'A=0; F=0x44;':''} T=-1;`);continue;}if(pc===0x00ba){cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x406f,0x6275].includes(pc)){error={pc,code:cpu.eval("DE")&255};break;}}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`RUN timeout ${lines.join(" | ")} pc=${cpu.eval('PC').toString(16)}`);
   results.push({lines,inputs,expectedValue,flags,before,varBase,beforeRun,biosEntry,biosEntryRAM,dispatchRegs,dispatchRAM,afterRun:snapshot(),runRegs:regs(),stubs,printed,error});
  }return results;
 },{expected:Array.from(rom)});
 for (const row of rows) {
   const actual=runApplicationBasic(row.lines.join('\n'));
   if(typeof row.expectedValue==='object'){
     assert.equal(row.error?.pc,0x406f,`ROM error entry ${row.lines.join(' | ')}`);
     assert.equal(row.error?.code,row.expectedValue.error,`ROM error code ${row.lines.join(' | ')}`);
     assert.match(actual,/Undefined line number/,`JS undefined line ${row.lines.join(' | ')}`);
   }else{
     const expected=row.expectedValue+'\n';
     assert.equal(row.error,null,`ROM error ${row.lines.join(' | ')}`);
     assert.equal(String.fromCharCode(...row.printed).replace(/\r\n/g,'\n'),expected,`ROM ${row.lines.join(' | ')}`);
     assert.equal(actual,expected,`JS ${row.lines.join(' | ')}`);
   }
 }
 console.log(`MSX ROM flow oracle: ${rows.length} SWAP/IF/RETURN/RESTORE cases matched, including undefined-line error class; exact screen text not compared`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
