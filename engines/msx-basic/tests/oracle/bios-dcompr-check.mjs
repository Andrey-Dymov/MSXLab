import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';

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
  for(const [a,b] of [[0x0020,0x0022],[0x146a,0x146f]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const [hl,de] of [[0,0],[0xffff,0xffff],[0,1],[1,0],[0x8000,0x7fff],[0x7fff,0x8000],[0x1200,0x12ff],[0x12ff,0x1200],[0x1234,0x2234],[0x2234,0x1234],[0x8080,0x0080],[0x0080,0x8080]])for(const flags of [0,1,0x40,0xff]){
   const stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);
   const before=snapshot();cpu.reset();cpu.eval(`PC=0x0020; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=${de}; A=0x55; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('SP')===stack+2&&cpu.eval('T')<=0)&&cycles++<20000)cpu.busClockPulsesZ80(1);
   if(cycles>=20000)throw Error(`DCOMPR timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({hl,de,flags,stack,before,after:snapshot(),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')},ix:cpu.eval('IX'),iy:cpu.eval('IY'),iff1:!!cpu.eval('IFF1')});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:0x0020,sp:row.stack,hl:row.hl,de:row.de,bc:0x1234,a:0x55,f:row.flags};const actual=executeDcompr(memory,input);
  assert.deepEqual(actual,row.regs,`registers hl=${row.hl} de=${row.de} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM hl=${row.hl} de=${row.de} flags=${row.flags}`);assert.deepEqual([row.ix,row.iy,row.iff1],[0x9abc,0xdef0,false]);
 }
 console.log(`MSX1 BIOS DCOMPR $0020: ${cases.length} cases matched against WebMSX, registers and 16 KiB RAM; verifies ROM, no interrupts`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
