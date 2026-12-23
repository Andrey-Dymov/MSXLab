// WebMSX exposes only IFF1; separate IFF2 is checked in bios-keyint-iff.test.mjs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBiosKeyInterruptTimer } from '../../src/core/bios-keyint-timer.mjs';
import { dispatchBiosKeyInterrupt } from '../../src/core/bios-keyint-status.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let p=0x0c56;p<=0x0c72;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const entry of [0x0c56,0x0c62,0x0c70])for(const value of [0,0x80,0xa0,0xff])for(const counter of [0,1,2,0x100,0xffff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,0x55);bus.write(0xfca2,counter&255);bus.write(0xfca3,counter>>>8);bus.write(0xfca0,0x34);bus.write(0xfca1,0x12);
   const before=snapshot();cpu.reset();cpu.eval(`PC=${entry}; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=${value}; F=0x81; IFF1=0; INT=1; ackINT=false; T=-1;`);
   let trace=[];let cycles=0;while(!([0x0ef1,0x0c73].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('T')<=0&&trace.length<30)trace.push(cpu.eval('PC').toString(16)+':'+cpu.eval('INT')+':'+cpu.eval('ackINT'));cpu.eval('ackINT=false; INT=1');cpu.busClockPulsesZ80(1);}
   if(cycles>=100000)throw Error(`IRQ timer timeout entry=${entry.toString(16)} value=${value} counter=${counter} PC=${cpu.eval('PC').toString(16)} trace=${trace}`);
   rows.push({entry,value,counter,before,after:snapshot(),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:row.entry,sp:0xf000,hl:0x3456,de:0xabcd,bc:0x1234,a:row.value,f:0x81,iff1:false};
  const actual=stepBiosKeyInterruptTimer(memory,input);
  assert.deepEqual(Object.fromEntries(Object.entries(actual).filter(([key])=>key!=='iff2')),row.regs,`registers entry=${row.entry.toString(16)} value=${row.value} counter=${row.counter}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM entry=${row.entry.toString(16)} value=${row.value} counter=${row.counter}`);
  if(row.entry===0x0c56 && (row.value&0x80)){ const linkedMemory=new Memory();linkedMemory.buffer(0,0x8000).set(rom);linkedMemory.buffer(0xc000,0x4000).set(row.before); let state=dispatchBiosKeyInterrupt(linkedMemory,{...input,pc:0x0c4d},()=>row.value);assert.equal(state.pc,0xfd9f);state={...state,pc:linkedMemory.read(state.sp)|(linkedMemory.read(state.sp+1)<<8),sp:(state.sp+2)&0xffff};state=stepBiosKeyInterruptTimer(linkedMemory,state);assert.deepEqual(Object.fromEntries(Object.entries(state).filter(([key])=>key!=='iff2')),row.regs); }
 }
 console.log(`PAL BIOS IRQ timer $0C56–$0C72: ${cases.length} cases matched WebMSX; default RET H.TIMI in linked cases; sprite/interval event callback, repeated IRQ disabled, delivery and timing external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
