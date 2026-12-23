import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { routeBiosOutdo } from '../../src/core/bios-outdo-route.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [a,b] of [[0x4a24,0x4a93],[0x5040,0x5179]]) for(let i=a;i<=b;i++)if(bus.read(i)!==expected[i])throw new Error(`Different ROM at ${i.toString(16)}`);
  const snap=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
  const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
  const output=[];
  for(const value of [0,1,2,9]) {
   for(const hook of [0xff48,0xff43,0xff66,0xff6b,0xff52,0xff9d,0xfee9,0xff5c,0xff70,0xffa2,0xfedf])bus.write(hook,0xc9);
   bus.write(0xf87c,1);bus.write(0xf6c6,0);bus.write(0xf6c7,0xe5);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf414,5);bus.write(0xf416,0);bus.write(0xf661,0);bus.write(0xf3b0,40);bus.write(0xf864,0);bus.write(0xf865,0);
   bus.write(0xf41c,0x64);bus.write(0xf41d,0);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xf6c2,0);bus.write(0xf6c3,0xe4);bus.write(0xf6c4,0);bus.write(0xf6c5,0xe4);bus.write(0xf6c6,0x10);bus.write(0xf6c7,0xe4);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);
   // Three independently executed statements: X=7; DEF FNA(X)=X;
   // PRINT FNA(FNA(value)). The input is already tokenized.
   const statements=[{at:0xe100,bytes:[0x58,0xef,0x18,0],stop:0x4601},{at:0xe300,bytes:[0x97,0xde,0x41,0x28,0x58,0x29,0xef,0x58,0],stop:0x485b},{at:0xe200,bytes:[0x91,0xde,0x41,0x28,0xde,0x41,0x28,0x11+value,0x29,0x29,0],stop:0x0018}];
   for(const st of statements){bus.write(st.at,0);for(let i=0;i<st.bytes.length;i++)bus.write(st.at+1+i,st.bytes[i]);}
   const before=snap(),phases=[];
   for(const st of statements){cpu.reset();cpu.eval(`PC=0x6d4b; SP=0xf000; HL=${st.at}; B=0x12; C=0x34; DE=0xe500; A=0x55; F=0x40; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!(cpu.eval('PC')===st.stop&&cpu.eval('T')<=0)&&n++<4000000){if(cpu.eval('T')<=0&&[0x4055,0x406f,0x475a,0x0018].includes(cpu.eval('PC')))throw new Error(`Unexpected boundary ${cpu.eval('PC').toString(16)} in ${st.at.toString(16)}`);cpu.busClockPulsesZ80(1);}if(n>=4000000)throw new Error(`Statement timeout at ${st.at.toString(16)}, PC=${cpu.eval('PC').toString(16)}`);phases.push({regs:regs(),ram:snap()});}
   output.push({value,before,statements,phases});
  }return output;
 },{expected:Array.from(rom)});
 for(const row of rows){
  const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
  let savedX;
  for(const [i,st] of row.statements.entries()){
   let state=runBasicPrintExecution(memory,{pc:0x6d4b,a:0x55,f:0x40,bc:0x1234,hl:st.at,de:0xe500,sp:0xf000},{stopAt:[st.stop]});
   for(let calls=0;state.pc===0x014a&&calls<8;calls++){
    state=routeBiosOutdo(memory,{...state,pc:0x145f});
    assert.equal(state.pc,0xfedf,'ISFLIO hook boundary');assert.equal(memory.read(0xfedf),0xc9,'ISFLIO hook must be RET');
    state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;
    state=routeBiosOutdo(memory,state);state=runBasicPrintExecution(memory,state,{stopAt:[st.stop]});
   }
   assert.deepEqual(state,row.phases[i].regs,`phase ${i} registers`);
   assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.phases[i].ram),`phase ${i} RAM`);
   if(i===0){savedX=Array.from(memory.buffer(0xe403,2));assert.notDeepEqual(savedX,[0,0],'X must be nonzero');}
   if(i===2)assert.deepEqual(Array.from(memory.buffer(0xe403,2)),savedX,'X not restored after nested call');
  }
 }
 console.log(`ROM nested FNA(FNA(value)) after X=7: ${rows.length} cases; three statements, RAM and registers compared before output; hooks RET, IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
