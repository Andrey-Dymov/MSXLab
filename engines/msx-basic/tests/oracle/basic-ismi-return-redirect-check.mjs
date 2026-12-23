import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let address=0x51ad;address<=0x51c8;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
  const results=[];
  for(const token of [0,0x80,0xff])for(const flags of [0,0x55,0xff]){
   bus.write(0xe101,token);bus.write(0xe2f0,0x77);
   // H_ISMI executes LD HL,$E200; EX (SP),HL; RET.
   [0x21,0x00,0xe2,0xe3,0xc9].forEach((value,i)=>bus.write(0xff7f+i,value));
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   cpu.reset();cpu.eval(`PC=0x51ad; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe300; IX=0x9abc; IY=0xdef0; A=0x7e; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('PC')===0xe200&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw new Error('H_ISMI path did not reach redirected return');
   const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   results.push({token,flags,before,after,pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return results;
 },{expected:Array.from(rom)});
 for(const row of rows)for(const run of [continueBasicExpression,runBasicPrintExecution]) {
  const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
  const actual=run(memory,{pc:0x51ad,a:0x7e,f:row.flags,bc:0x1234,de:0xe300,hl:0xe100,sp:0xf000},{stopAt:[0xe200],onFunctionStatementHook:(mem,s)=>{const saved=mem.read(s.sp)|(mem.read((s.sp+1)&65535)<<8);mem.write(s.sp,0);mem.write((s.sp+1)&65535,0xe2);s.hl=saved;}});
  assert.deepEqual(actual,{pc:row.pc,a:row.a,f:row.f,bc:row.bc,de:row.de,hl:row.hl,sp:row.sp},`token ${row.token}, flags ${row.flags}`);
  assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),'RAM mismatch');
  assert.equal(actual.hl,0x51c6,'hook must exchange original return');assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
 }
 console.log(`H_ISMI redirected return LD HL,E200 / EX (SP),HL / RET: ${rows.length} ROM cases, two JS entry flows; IRQ and arbitrary hooks not checked`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
