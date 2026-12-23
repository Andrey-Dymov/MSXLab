import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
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
  for(let p=0x0c4d;p<=0x0c55;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const value of [0,1,0x1f,0x20,0x40,0x7f,0x80,0xa0,0xff])for(const flags of [0,0xff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,0x55);const sp=0xf000,before=snapshot();cpu.reset();
   machine.vdp.eval(`F=${(value>>7)&1}; spritesCollided=${(value>>5)&1}; spritesInvalid=${value&0x40 ? value&31 : -1}; spritesMaxComputed=${value&31}; register[15]=0; dataFirstWrite=0x73;`);
   cpu.eval(`PC=0x0c4d; SP=${sp}; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=0x32; F=${flags}; IFF1=0; INT=1; ackINT=false; T=-1;`);
   let cycles=0;while(!([0xfd9f,0x0d02].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw Error(`KEYINT timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({value,flags,sp,before,after:snapshot(),statusAfter:machine.vdp.eval('status[0]'),firstAfter:machine.vdp.eval('dataFirstWrite'),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:0x0c4d,sp:row.sp,hl:0x3456,de:0xabcd,bc:0x1234,a:0x32,f:row.flags,iff1:false};let reads=0;
  const actual=dispatchBiosKeyInterrupt(memory,input,()=>{reads++;return row.value});
  assert.equal(reads,1);assert.deepEqual(actual,row.regs,`registers value=${row.value} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM value=${row.value}`);
 }
 console.log(`PAL BIOS IRQ status dispatch $0C4D–$0C55: ${cases.length} cases matched WebMSX; VDP read effects delegated, H.TIMI/return and timing external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
