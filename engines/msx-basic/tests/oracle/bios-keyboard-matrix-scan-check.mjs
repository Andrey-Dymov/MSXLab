import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { scanBiosKeyboardMatrix } from '../../src/core/bios-keyboard-matrix-scan.mjs';
import { executeBiosKeyInterrupt } from '../../src/core/bios-keyint-chain.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH), html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(let p=0x0d12;p<=0x0d32;p++)if(bus.read(p)!==expected[p])throw Error('wrong ROM');
 const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')});const results=[];
 for(const upper of [0,0x50,0xf0])for(const enstop of [0,1,0x80])for(const sixth of [0,0xe8,0xff])for(const initialFlags of [0,0xff]){
  const keys=Array.from({length:11},(_,i)=>i===6?sixth:(i*37+upper)&255),writes=[];let selected=0;bus.connectInputDevice(0xaa,()=>upper|5);bus.connectOutputDevice(0xaa,v=>{selected=v;writes.push(v)});bus.connectInputDevice(0xa9,()=>keys[selected&15]);
  for(let p=0xc000;p<0xffff;p++)bus.write(p,0x55);bus.write(0xfbb0,enstop);const before=snapshot();cpu.reset();cpu.eval(`PC=0x0d12; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0x5678; A=0xaa; F=${initialFlags}; IFF1=0; INT=1; ackINT=false; T=-1;`);const input=regs();let cycles=0;while(!([0x0d33,0x0d3a].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);if(cycles>=100000)throw Error('timeout');results.push({upper,keys,before,input,after:snapshot(),output:regs(),writes});
 }return results;},{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);let selected=0;const writes=[],ports={read:p=>p===0xaa?row.upper|5:row.keys[selected&15],write:(p,v)=>{assert.equal(p,0xaa);selected=v;writes.push(v)}};const actual=scanBiosKeyboardMatrix(memory,row.input,ports);assert.deepEqual(actual,row.output,JSON.stringify([row.upper,row.keys[6],row.input.f]));assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after));assert.deepEqual(writes,row.writes);const linked=new Memory();linked.buffer(0xc000,0x4000).set(row.before);selected=0;writes.length=0;const result=executeBiosKeyInterrupt(linked,row.input,{keyboardPorts:ports});assert.deepEqual(result.state,row.output);assert.equal(result.boundary,row.output.pc===0x0d33?'hot-break':'keyboard-change-detection');assert.deepEqual(linked.buffer(0xc000,0x4000),Uint8Array.from(row.after));assert.deepEqual(writes,row.writes);}
 console.log(`MSX1 BIOS keyboard matrix scan $0D12–$0D32: ${cases.length} cases matched WebMSX CPU, RAM and port writes; PPI inputs simulated; hot break, change detection and input timing external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
