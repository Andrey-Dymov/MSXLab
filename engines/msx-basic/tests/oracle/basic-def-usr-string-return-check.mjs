import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else{res.setHeader('content-type','text/html');res.end(html);}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [a,b] of [[0x4fd5,0x501c],[0x328c,0x3299]])for(let i=a;i<=b;i++)if(bus.read(i)!==expected[i])throw Error(`ROM mismatch at ${i.toString(16)}`);
  const snap=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
  const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
  const run=(target,stage)=>{let n=0;while(!(cpu.eval('PC')===target&&cpu.eval('T')<=0)&&n++<1000000)cpu.busClockPulsesZ80(1);if(n>=1000000)throw Error(`${stage} timeout PC=${cpu.eval('PC').toString(16)}`);};
  const results=[];
  for(const text of ['', 'ABC', 'HELLO WORLD']) for(const flags of [0x40,0x41]){ const number = null;
   const input=[0x97,0xdd,...(number===null?[]:[0x11+number]),0xef,0x1c,0x00,0xe3,0];
   bus.write(0xe100,0);for(let i=0;i<input.length;i++)bus.write(0xe101+i,input[i]);for(const hook of [0xff43,0xff48,0xff66,0xff6b,0xff70,0xff93,0xff9d,0xffa2])bus.write(hook,0xc9);
   bus.write(0xf87c,1);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf674,0);bus.write(0xf675,0xe8);bus.write(0xf69b,0);bus.write(0xf69c,0xe9);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xf6c2,0);bus.write(0xf6c3,0xe2);bus.write(0xf6c4,0);bus.write(0xf6c5,0xe2);bus.write(0xf6c6,16);bus.write(0xf6c7,0xe2);bus.write(0xf000,0x23);bus.write(0xf001,0xc1);for(let i=0;i<24;i++)bus.write(0xe200+i,0xa0+i);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);
   // Independent machine routine: LD ($E2F0),A; RET. It does not modify flags.
   [0x32,0xf0,0xe2,0xc9].forEach((v,i)=>bus.write(0xe300+i,v));bus.write(0xe2f0,0);
   const beforeDef=snap();cpu.reset();cpu.eval(`PC=0x6d4b; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe300; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
   run(0x4601,'DEF USR');const defRegs=regs(),afterDef=snap();
   const call=[0,0x28,0x22,...[...text].map(c=>c.charCodeAt(0)),0x22,0x29,0];call.forEach((v,i)=>bus.write(0xe400+i,v));bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
   const beforeCall=snap();cpu.reset();cpu.eval(`PC=0x4fd5; SP=0xf000; HL=0xe400; B=0x12; C=0x34; DE=0xe500; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
   run(0x67d3,'string free entry');const freeEntry=regs(),freeEntryRam=snap();run(0x4fee,'string free return');const freeReturn=regs(),freeReturnRam=snap();run(0xe300,'USR entry');const userRegs=regs(),userRam=snap();run(0x3297,'USR RET');const returnRegs=regs(),returnRam=snap();run(0xc123,'BASIC return');const finalRegs=regs(),finalRam=snap();
   results.push({number,text,flags,input,call,beforeDef,afterDef,defRegs,beforeCall,freeEntry,freeEntryRam,freeReturn,freeReturnRam,userRegs,userRam,returnRegs,returnRam,finalRegs,finalRam});
  }return results;
 },{expected:Array.from(rom)});
 const continueTo = (mem, initial, target) => {
  let state = initial;
  for (let i=0;i<100;i++) {
   state=continueBasicExpression(mem,state,{stopAt:[target,0x0020]});
   if(state.pc===target)return state;
   if(state.pc!==0x0020)throw new Error(`Unexpected BASIC boundary $${state.pc.toString(16)}`);
   state=executeDcompr(mem,state);
  }
  throw new Error('BASIC continuation limit');
 };
 for(const row of rows){
  const mem=new Memory();mem.buffer(0,0x8000).set(rom);mem.buffer(0xc000,0x4000).set(row.beforeDef);
  const def=runBasicPrintExecution(mem,{pc:0x6d4b,a:0x55,f:row.flags,bc:0x1234,hl:0xe100,de:0xe300,sp:0xf000},{stopAt:[0x4601,0x6275,0x406d,0x4055]});
  assert.deepEqual(def,row.defRegs,'DEF state');assert.deepEqual(mem.buffer(0xc000,0x4000),Uint8Array.from(row.afterDef),'DEF RAM');
  row.call.forEach((v,i)=>mem.write(0xe400+i,v));mem.write(0xf000,0x23);mem.write(0xf001,0xc1);assert.deepEqual(mem.buffer(0xc000,0x4000),Uint8Array.from(row.beforeCall),'call initial RAM');
  const freeEntry=continueTo(mem,{pc:0x4fd5,a:0x55,f:row.flags,bc:0x1234,de:0xe500,hl:0xe400,sp:0xf000},0x67d3);
  assert.deepEqual(freeEntry,row.freeEntry,'string free entry registers'); assert.deepEqual(mem.buffer(0xc000,0x4000),Uint8Array.from(row.freeEntryRam),'string free entry RAM');
  const freeReturn=continueTo(mem,freeEntry,0x4fee); assert.deepEqual(freeReturn,row.freeReturn,'string free return registers'); assert.deepEqual(mem.buffer(0xc000,0x4000),Uint8Array.from(row.freeReturnRam),'string free return RAM');
  const user=continueTo(mem,freeReturn,0xe300);
  assert.equal(user.a,3,`USR type, JS pc=${user.pc.toString(16)}, ROM pc=${row.userRegs.pc.toString(16)}, ROM A=${row.userRegs.a}`); assert.deepEqual(user,row.userRegs,'USR entry state');assert.deepEqual(mem.buffer(0xc000,0x4000),Uint8Array.from(row.userRam),'USR entry RAM');
  // Explicit JS equivalent of the four-byte machine routine, not a Z80 emulator.
  mem.write(0xe2f0,user.a);const pc=mem.read(user.sp)|(mem.read((user.sp+1)&0xffff)<<8);const back={...user,pc,sp:(user.sp+2)&0xffff};
  assert.deepEqual(back,row.returnRegs,'USR return state');assert.deepEqual(mem.buffer(0xc000,0x4000),Uint8Array.from(row.returnRam),'USR return RAM');
  const final=continueTo(mem,back,0xc123);assert.deepEqual(final,row.finalRegs,'BASIC return state');assert.deepEqual(mem.buffer(0xc000,0x4000),Uint8Array.from(row.finalRam),'BASIC return RAM');
 }
 console.log(`DEF USR(string) → machine routine → BASIC return: ${rows.length} cases compared including temporary-string free; explicit JS equivalent, standard hooks RET, IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
