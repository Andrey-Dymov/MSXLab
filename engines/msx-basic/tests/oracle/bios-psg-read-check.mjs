import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { executeBiosPsgRead } from '../../src/core/bios-psg-read.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  // Refuse to infer this particular BIOS implementation from an unrelated ROM.
  for(const [a,b] of [[0x0096,0x0098],[0x110c,0x1112]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const entry of [0x0096,0x110c,0x110e])for(const a of [0,7,11,14,15,0xff])for(const flags of [0,0x55,0xff])for(const iff of [0,1]){
   const stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);
   const before=snapshot();cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=${a}; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=${iff}; ackINT=false; T=-1;`);
   let cycles=0;const io=[];while(!(cpu.eval('SP')===stack+2&&cpu.eval('T')<=0)&&cycles++<20000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x110e)io.push(['write',0xa0,cpu.eval('A')]);if(pc===0x1112)io.push(['read',0xa2,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
   if(cycles>=20000)throw Error(`RDPSG timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({entry,a,flags,stack,iff,before,after:snapshot(),io,regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')},ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:row.entry,sp:row.stack,hl:0x3456,de:0xabcd,bc:0x1234,a:row.a,f:row.flags,iff1:!!row.iff};const io=[];const actual=executeBiosPsgRead(memory,input,{write:(port,value)=>io.push(['write',port,value]),read:port=>{const value=row.io[1][2];io.push(['read',port,value]);return value;}});
  assert.deepEqual(io,row.io,`port operations entry=${row.entry} a=${row.a}`);assert.deepEqual(actual,row.regs,`registers entry=${row.entry} a=${row.a} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM entry=${row.entry} a=${row.a}`);assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
 }
 console.log(`MSX1 BIOS RDPSG $0096/$110C/$110E: ${cases.length} cases matched against WebMSX, register and port operation sequence, 16 KiB RAM; verifies ROM, PSG reads replayed, no PSG model or interrupt delivery`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
