import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
import { executeInitioQueueStart } from '../../src/core/bios-initio-queue-start.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),psg=machine.psg;
  for(const [a,b] of [[0x04d3,0x04e1],[0x14da,0x14ea],[0x1504,0x150f],[0x1102,0x110b]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const value of [0,1,2])for(const high of [0,0x7f,0xff])for(const flags of [0,0x55,0xff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,0x55);bus.write(0xf3f3,0);bus.write(0xf3f4,0xe2);for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(15);psg.outputA1(15);psg.outputA0(0);
   const before=snapshot(),sp=0xf000;cpu.reset();cpu.eval(`PC=0x04d3; SP=${sp}; HL=0x0080; B=${high}; C=0x34; DE=0xf975; A=${value}; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;const io=[];while(!(cpu.eval('PC')===0x04e2&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x1103||pc===0x1107)io.push(['write',pc===0x1107?0xa1:0xa0,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
   if(cycles>=100000)throw Error(`INITIO queue timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({value,high,flags,sp,before,after:snapshot(),io,regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')},psg:psg.eval('register.slice()'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:0x04d3,sp:row.sp,hl:0x0080,de:0xf975,bc:(row.high<<8)|0x34,a:row.value,f:row.flags,iff1:false};const io=[];const psg=new PsgRegisters();const ports={write(port,value){io.push(['write',port,value]);psg.write(port,value);}};const actual=executeInitioQueueStart(memory,input,ports);delete actual.iff2;
  assert.deepEqual(io,row.io,`port events a=${row.value} flags=${row.flags}`);assert.deepEqual(actual,row.regs,`registers a=${row.value} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM a=${row.value} flags=${row.flags}`);assert.deepEqual(Array.from(psg.registers),row.psg);assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
 }
 console.log(`MSX1 BIOS INITIO queue start $04D3→$04E2: ${cases.length} cases matched WebMSX CPU, ports, PSG registers and 16 KiB RAM; later queue initialization and device timing remain boundaries`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
