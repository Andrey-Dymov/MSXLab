import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { executeInifnk } from '../../src/core/bios-inifnk.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
import { executeBiosInitio } from '../../src/core/bios-initio.mjs';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
import { VdpVram } from '../../src/core/vdp-vram.mjs';
import { executeBiosKeyInterrupt } from '../../src/core/bios-keyint-chain.mjs';
import { enterBiosVdpInterruptBoundary } from '../../src/core/bios-vdp-ei.mjs';
import { beginBiosInit32ToEi } from '../../src/core/bios-init32-start.mjs';
import { dispatchBiosKeyInterrupt } from '../../src/core/bios-keyint-status.mjs';
import { beginBiosInit32 } from '../../src/core/bios-init32-start.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),psg=machine.psg,vdp=machine.vdp;if(!vdp.eval('isV9918'))throw Error('Oracle is not TMS9918');
  for(const [a,b] of [[0x006f,0x0071],[0x0538,0x0563],[0x0577,0x0593],[0x003b,0x003d],[0x049d,0x050d],[0x08da,0x08de],[0x1102,0x1112],[0x1477,0x1489],[0x14da,0x14ea],[0x1504,0x150f],[0x0020,0x0022],[0x146a,0x146f],[0x003e,0x0040],[0x139d,0x1448],[0x7c76,0x7c9f],[0x7d5d,0x7d74],[0x7f27,0x7fb6]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`Mapped ROM mismatch $${p.toString(16)}`);
  const rows=[];
  for(const f of [0]) {
   const writable=[];for(let page=0x80;page<=0xff;page++){const p=page<<8,old=bus.read(p);bus.write(p,old^255);const yes=bus.read(p)===(old^255);bus.write(p,old);writable.push(yes);}
   for(let p=0x8000;p<0xffff;p++)bus.write(p,0);
   for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(15);psg.outputA1(15);psg.outputA0(0);
   vdp.eval('vram.fill(0); register.fill(0); vramPointer=0; dataFirstWrite=null; dataPreRead=0;');
   const before=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i));
   cpu.reset();cpu.eval(`PC=0x7c76; SP=0xf000; HL=0x1234; B=0x56; C=0x78; DE=0x9abc; A=0xde; F=${f}; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('PC')===0x003e&&cpu.eval('T')<=0)&&cycles++<10000000)cpu.busClockPulsesZ80(1);
   if(cycles>=10000000)throw Error(`timeout at ${cpu.eval('PC').toString(16)}`);
   const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')});
   const after=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),inifnkEntry=regs();
   cycles=0;while(!(cpu.eval('PC')===0x7ca0&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`INIFNK timeout at ${cpu.eval('PC').toString(16)}`);
   const biosAfter=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),biosRegs=regs();
   cycles=0;while(!(cpu.eval('PC')===0x0020&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`DCOMPR timeout at ${cpu.eval('PC').toString(16)}`);
   const afterDCOMPR=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),regsDCOMPR=regs();
   cycles=0;while(!(cpu.eval('PC')===0x7e94&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`DCOMPR return timeout at ${cpu.eval('PC').toString(16)}`);
   const afterCompare=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),compareRegs=regs();
   cycles=0;while(!(cpu.eval('PC')===0x003b&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`INITIO timeout at ${cpu.eval('PC').toString(16)}`);
   const afterINITIO=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),regsINITIO=regs();
   cycles=0;const io=[];while(!(cpu.eval('PC')===0x7ce1&&cpu.eval('T')<=0)&&cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if([0x1103,0x1107,0x110e,0x04bb].includes(pc))io.push(['write',pc===0x1107?0xa1:pc===0x04bb?0x90:0xa0,cpu.eval('A')]);if(pc===0x1112)io.push(['read',0xa2,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
   if(cycles>=1000000)throw Error(`INITIO return timeout at ${cpu.eval('PC').toString(16)}`);
   const afterInitio=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),initioRegs=regs(),initioIff1=!!cpu.eval('IFF1'),psgState=psg.eval('register.slice()');
   cycles=0;while(!(cpu.eval('PC')===0x006f&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`INIT32 timeout at ${cpu.eval('PC').toString(16)}`);
   bus.write(0xfd9a,0xc9); bus.write(0xfd9f,0xc9);
   const afterINIT32=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),regsINIT32=regs();
   cycles=0;while(!(cpu.eval('PC')===0x0588&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error('INIT32 EI timeout');
   const beforeEI=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),eiEntry={...regs(),iff1:!!cpu.eval('IFF1')};
   cycles=0;while(!(cpu.eval('PC')===0x0038&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`VDP IRQ was not delivered during INIT32, PC=${cpu.eval('PC').toString(16)}`);
   const irqRegs=()=>({...regs(),af2:cpu.eval('AF2'),bc2:cpu.eval('BC2'),de2:cpu.eval('DE2'),hl2:cpu.eval('HL2'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),iff1:!!cpu.eval('IFF1')});
   bus.write(0xfd9a,0xc9); bus.write(0xfd9f,0xc9); // Explicit empty test hooks.
   const beforeIRQ=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),irqEntry=irqRegs();
   const vdpEvents={vertical:!!vdp.eval('F'),collision:!!vdp.eval('spritesCollided'),invalid:vdp.eval('spritesInvalid'),max:vdp.eval('spritesMaxComputed'),first:vdp.eval('dataFirstWrite')};
   cycles=0;while(!(cpu.eval('PC')===0xfd9a&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw Error(`IRQ H.KEYI entry timeout ${cpu.eval('PC').toString(16)}`);
   cycles=0;while(!(cpu.eval('PC')===0xfd9f&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw Error(`IRQ H.TIMI entry timeout ${cpu.eval('PC').toString(16)}`);
   const status=cpu.eval('A'),statusLatch=vdp.eval('dataFirstWrite'),statusAfter=vdp.input99();
   cycles=0;while(!(cpu.eval('PC')===0x0c90&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw Error(`IRQ keyboard entry timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({f,afterINIT32,regsINIT32,beforeEI,eiEntry,beforeIRQ,irqEntry,vdpEvents,status,statusLatch,statusAfter,afterIRQ:Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),irqKeyboard:irqRegs()});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){
  const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0x8000,0x8000).set(row.afterINIT32);
  const vdp=new VdpVram();
  const beforeEi=beginBiosInit32ToEi(memory,row.regsINIT32,vdp);
  for(const name of ['pc','sp','a','f','bc','de','hl','iff1'])assert.equal(beforeEi[name],row.eiEntry[name],name);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.beforeEI),'INIT32 to EI RAM');
  const boundary=enterBiosVdpInterruptBoundary(memory,beforeEi);
  assert.equal(row.irqEntry.pc,0x0038);assert.equal(row.irqEntry.iff1,false);
  assert.equal(row.irqEntry.sp,(boundary.sp-2)&0xffff);
  for(const name of ['a','f','bc','de','hl'])assert.equal(boundary[name],row.irqEntry[name],name);
  const sp=row.irqEntry.sp;memory.write(sp,boundary.pc&255);memory.write(sp+1,boundary.pc>>>8);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.beforeIRQ),'RAM after real IRQ acceptance');
  // Alternate registers/IX/IY are unchanged by this INIT32 segment and supplied at IRQ.
  const irqState={...row.irqEntry,...boundary,pc:0x0038,sp,iff1:false,iff2:false};
  if(row.vdpEvents.vertical)vdp.signalVerticalInterrupt();
  if(row.vdpEvents.collision)vdp.signalSpriteCollision();
  vdp.setSpriteScanResult(row.vdpEvents.max,row.vdpEvents.invalid);
  assert.equal(vdp.state.first,row.vdpEvents.first,'VDP control latch at IRQ');
  let statusReads=0;
  const readStatus=()=>{statusReads++;const value=vdp.read(0x99);assert.equal(value,row.status,'VDP status at H.TIMI');assert.equal(vdp.state.first,row.statusLatch,'VDP control latch cleared');return value;};
  let result=executeBiosKeyInterrupt(memory,irqState,{readStatus,ports:{}});
  assert.equal(result.boundary,'H.KEYI');let actual=result.state;
  for(const hook of ['H.KEYI','H.TIMI']){
   assert.equal(result.boundary,hook);assert.equal(memory.read(actual.pc),0xc9);
   actual.pc=memory.read(actual.sp)|(memory.read(actual.sp+1)<<8);actual.sp=(actual.sp+2)&0xffff;
   result=executeBiosKeyInterrupt(memory,actual,{readStatus,ports:{}});actual=result.state;
  }
  assert.equal(result.boundary,'keyboard-handler');assert.equal(statusReads,1);assert.equal(vdp.read(0x99),row.statusAfter,'status flags cleared after IRQ read');
  // WebMSX exposes a single IFF1, so it cannot independently verify IFF2.
  const {iff2: _iff2, ...comparable}=actual;
  assert.deepEqual(comparable,row.irqKeyboard,'actual boot VDP IRQ registers through keyboard boundary');
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterIRQ),'actual boot VDP IRQ RAM through keyboard boundary');
 }
 console.log(`MSX1 BASIC boot real VDP IRQ → JS IRQ → keyboard boundary: ${rows.length} cases matched; INIT32 and IRQ on JS; IRQ accepted by WebMSX, alternate registers supplied at IRQ, empty hooks, VDP status latched from WebMSX event state, scheduler/keyboard external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
