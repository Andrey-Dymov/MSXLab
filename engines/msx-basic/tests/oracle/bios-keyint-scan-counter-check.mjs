import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBiosKeyInterruptScanCounter } from '../../src/core/bios-keyint-scan-counter.mjs';
import { executeBiosKeyInterrupt } from '../../src/core/bios-keyint-chain.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let p=0x0c90;p<=0x0c98;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const counter of [0,1,2,3,0x10,0x80,0xff])for(const flags of [0,1,0x55,0xaa,0xff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,0x55);bus.write(0xf3f6,counter);const before=snapshot();cpu.reset();cpu.eval(`PC=0x0c90; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=0xa7; F=${flags}; IFF1=0; INT=1; ackINT=false; T=-1;`);
   let cycles=0;while(!([0x0d02,0x0c99].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw Error(`timeout counter=${counter}`);
   rows.push({counter,flags,before,after:snapshot(),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:0x0c90,sp:0xf000,hl:0x3456,de:0xabcd,bc:0x1234,a:0xa7,f:row.flags,iff1:false};
  const actual=stepBiosKeyInterruptScanCounter(memory,input);assert.deepEqual(actual,row.regs,`registers counter=${row.counter} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM counter=${row.counter}`);
  if(row.counter===1){const linkedMemory=new Memory();linkedMemory.buffer(0xc000,0x4000).set(row.before);const result=executeBiosKeyInterrupt(linkedMemory,input,{scanCounter:true});assert.equal(result.boundary,'joystick-handler');assert.deepEqual(result.state,row.regs);}
 }
 console.log(`PAL BIOS IRQ keyboard scan counter $0C90–$0C98: ${cases.length} cases matched WebMSX; joystick input, full keyboard scan and timing external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
