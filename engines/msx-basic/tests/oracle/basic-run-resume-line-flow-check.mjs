import { selectBasicErrorHandler } from '../../src/rom/basic-error-handler-select.mjs';
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let i=0x4601;i<=0x4665;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
  const rows=[];
  for(const target of [20,30,99])for(const explicitLet of [false,true]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};for(const hook of [0xff3e,0xff43,0xff48,0xff4d,0xffb1,0xff66,0xff6b,0xff70,0xffa2,0xfecb,0xfed0,0xfed5,0xfeda,0xff5c,0xfef8])bus.write(hook,0xc9);
   bus.write(0xf87c,1);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xfbd8,0);bus.write(0xf7c4,0);
   word(0xf6c2,0xe200);word(0xf6c4,0xe200);word(0xf6c6,0xe210);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);for(let i=0;i<24;i++)bus.write(0xe200+i,0xa0+i);
   const statement=(n)=>[...(explicitLet?[0x88]:[]),0x41,0x25,0xef,0x11+n];
   const first=[0x95,0xa6,0x89,0x0e,100,0,0x3a,0xa6,0x16,0x3a,...statement(1),0x3a,0x81,0];
   const second=[...statement(2),0x3a,0x81,0];const handler=[0xa7,0x0e,target,0,0];const base=0xe300,sub=base+4+first.length,handlerAddr=sub+4+second.length,next=handlerAddr+4+handler.length;
   word(base,sub);word(base+2,10);for(let i=0;i<first.length;i++)bus.write(base+4+i,first[i]);
   word(sub,handlerAddr);word(sub+2,target);for(let i=0;i<second.length;i++)bus.write(sub+4+i,second[i]);word(handlerAddr,next);word(handlerAddr+2,100);for(let i=0;i<handler.length;i++)bus.write(handlerAddr+4+i,handler[i]);
   word(next,0);bus.write(base-1,0);word(0xf676,base);word(0xf6c2,next+2);word(0xf674,0xee00);word(0xf672,0xed00);word(0xf000,0x4601);bus.write(0xf85f,0);bus.write(0xf415,0);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval('PC=0x479e; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0xe400; A=0; F=0x40; IFF1=0; ackINT=false; T=-1;');
   let visits=0,stubs=0,gosubs=0,returns=0,resumes=0,cycles=0;while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x4601)visits++;if(pc===0x406f)gosubs++;if(pc===0x40a4)returns++;if(pc===0x495d)resumes++;if(pc===0x7304 && (bus.read(cpu.eval('SP'))|(bus.read((cpu.eval('SP')+1)&65535)<<8))===0x6417)break;if(pc===0x00ba){const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);stubs++;continue;}if([0x4055,0x6275].includes(pc))throw new Error(`BASIC error at ${pc.toString(16)}`);}cpu.busClockPulsesZ80(1);}
   if(cycles>=1000000)throw new Error(`timeout at ${cpu.eval('PC').toString(16)}`);
   const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));rows.push({target,explicitLet,varBase:next+2,before,after,stubs,visits,gosubs,returns,resumes,registers:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),iff1:!!cpu.eval('IFF1')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let state={pc:0x479e,sp:0xf000,hl:0xe100,bc:0x1234,de:0xe400,a:0,f:0x40,iff1:false};let visits=0,stubs=0;
  let comparisons=0,gosubs=0,returns=0,resumes=0;
  for(let i=0;i<64;i++){state=continueBasicExpression(memory,state,{stopAt:[0x00ba,0x0020,0x4055,0x6275,0x7304,0x406f,0x40a4,0x495d]});if(state.pc===0x7304)break;
   if(state.pc===0x495d){resumes++;state=continueBasicExpression(memory,state,{stopAt:[0x00ba,0x0020,0x4055,0x6275,0x7304,0x406f,0x40a4]});}
   if(state.pc===0x406f){gosubs++;state=continueBasicExpression(memory,state,{stopAt:[0x62f0]});continue;}
   if(state.pc===0x40a4){returns++;state=selectBasicErrorHandler(memory,state);continue;}
   if(state.pc===0x00ba){state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;stubs++;continue;}
   if(state.pc===0x0020){const sub=(a,b)=>{const d=a-b,v=d&255;return[v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};[state.a,state.f]=sub(state.hl>>>8,state.de>>>8);if(state.a===0)[state.a,state.f]=sub(state.hl&255,state.de&255);state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;comparisons++;continue;}
   throw new Error(`Unexpected boundary ${state.pc.toString(16)}`);}
  assert.equal(state.pc,0x7304);assert.equal(stubs,row.stubs);assert.equal(stubs,row.visits);assert.equal(row.gosubs,1);assert.equal(row.returns,1);assert.equal(gosubs,row.gosubs);assert.equal(returns,row.returns);assert.equal(resumes,1);assert.equal(resumes,row.resumes);assert.equal(memory.read(row.varBase+3)|(memory.read(row.varBase+4)<<8),2);delete state.iff2;assert.deepEqual(state,row.registers,`registers target ${row.target}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),'RAM mismatch');
 }
 console.log(`ROM BASIC RUN → ON ERROR → handler → RESUME line → end: ${rows.length} cases matched, registers, IFF1 and 16 KiB RAM; prepared tokenized program, ISCNTC stubbed, DCOMPR modeled in JS, stops at end cleanup`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
