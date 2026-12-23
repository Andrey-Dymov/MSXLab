import { initializeBiosScreenCursor } from '../../src/core/bios-screen-cursor-home.mjs';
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
import { enterBiosVdpInterruptBoundary } from '../../src/core/bios-vdp-ei.mjs';
import { beginBiosInit32ToEi, resumeBiosInit32AfterBlank, continueBiosInit32ColorToEi } from '../../src/core/bios-init32-start.mjs';
import { resumeBiosScreenRegisterWrite } from '../../src/core/bios-screen-shadow.mjs';
import { beginBiosScreenColorFill, enterBiosScreenColorFillBoundary, stepBiosScreenColorFill } from '../../src/core/bios-screen-color-fill.mjs';
import { beginBiosScreenNameClear } from '../../src/core/bios-screen-name-clear.mjs';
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
  for(const [a,b] of [[0x0792,0x07a0],[0x0a69,0x0a6c],[0x0a7f,0x0a84],[0x077e,0x0791],[0x0815,0x0823],[0x006f,0x0071],[0x0538,0x0563],[0x0577,0x0593],[0x07f7,0x0801],[0x0832,0x083a],[0x003b,0x003d],[0x049d,0x050d],[0x08da,0x08de],[0x1102,0x1112],[0x1477,0x1489],[0x14da,0x14ea],[0x1504,0x150f],[0x0020,0x0022],[0x146a,0x146f],[0x003e,0x0040],[0x139d,0x1448],[0x7c76,0x7c9f],[0x7d5d,0x7d74],[0x7f27,0x7fb6]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`Mapped ROM mismatch $${p.toString(16)}`);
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
   bus.write(0xfd9a,0xc9);bus.write(0xfd9f,0xc9); // standard empty hooks, explicitly prepared
   const afterINIT32=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),regsINIT32=regs();
   cycles=0;while(!(cpu.eval('PC')===0x0588&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`WRTVDP EI timeout PC=${cpu.eval('PC').toString(16)}`);
   const beforeEI=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),eiEntry={...regs(),iff1:!!cpu.eval('IFF1')};
   cycles=0;while(!(cpu.eval('PC')===0x0038&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`Real VDP IRQ not delivered after EI PC=${cpu.eval('PC').toString(16)}`);
   const irqEntry={...regs(),iff1:!!cpu.eval('IFF1')};
   const afterIRQ=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i));
   cycles=0;while(!(cpu.eval('PC')===0x058a&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`IRQ return timeout PC=${cpu.eval('PC').toString(16)}`);
   const afterReturn=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),returnRegs={...regs(),iff1:!!cpu.eval('IFF1')};
   cycles=0;while(!(cpu.eval('PC')===0x07f7&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`INIT32 resume timeout PC=${cpu.eval('PC').toString(16)}`);
   const afterResume=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),resumeRegs={...regs(),iff1:!!cpu.eval('IFF1')};
   cycles=0;while(!(cpu.eval('PC')===0x0588&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`Color register write timeout PC=${cpu.eval('PC').toString(16)}`);
   const afterColor=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),colorRegs={...regs(),iff1:!!cpu.eval('IFF1')},vdpRegs=Array.from(vdp.eval('register.slice(0,8)'));
   cycles=0;while(!(cpu.eval('PC')===0x0564&&cpu.eval('T')<=0)&&cycles++<1000000){cpu.eval('ackINT=false; INT=1');cpu.busClockPulsesZ80(1);}
   if(cycles>=1000000)throw Error(`color fill timeout PC=${cpu.eval('PC').toString(16)}`);
   const afterFill=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),fillRegs={...regs(),iff1:!!cpu.eval('IFF1')},fillVram=vdp.eval('vram.slice(0,0x4000)'),fillVdp={pointer:vdp.eval('vramPointer'),first:vdp.eval('dataFirstWrite'),preRead:vdp.eval('dataPreRead'),registers:vdp.eval('register.slice(0,8)')};
   cycles=0;while(!(cpu.eval('PC')===0x0792&&cpu.eval('T')<=0)&&cycles++<3000000){cpu.eval('ackINT=false; INT=1');cpu.busClockPulsesZ80(1);}
   if(cycles>=3000000)throw Error(`name fill timeout PC=${cpu.eval('PC').toString(16)}`);
   const afterName=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),nameRegs={...regs(),iff1:!!cpu.eval('IFF1')},nameVram=vdp.eval('vram.slice(0,0x4000)'),nameVdp={pointer:vdp.eval('vramPointer'),first:vdp.eval('dataFirstWrite'),preRead:vdp.eval('dataPreRead'),registers:vdp.eval('register.slice(0,8)')};
   cycles=0;while(!(cpu.eval('PC')===0x0b26&&cpu.eval('T')<=0)&&cycles++<1000000){cpu.eval('ackINT=false; INT=1');cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error('timeout to function-key display');
   const afterCursor=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),cursorRegs={...regs(),iff1:!!cpu.eval('IFF1')};
   rows.push({afterCursor,cursorRegs,afterName,nameRegs,nameVram,nameVdp,afterINIT32,regsINIT32,beforeEI,eiEntry,afterIRQ,irqEntry,afterReturn,returnRegs,afterResume,resumeRegs,afterColor,colorRegs,vdpRegs,afterFill,fillRegs,fillVram,fillVdp});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){
  const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0x8000,0x8000).set(row.afterINIT32);
  const vdp = new VdpVram();
  const beforeEi=beginBiosInit32ToEi(memory,row.regsINIT32,vdp);
  for(const name of ['pc','sp','a','f','bc','de','hl','iff1'])assert.equal(beforeEi[name],row.eiEntry[name],name);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.beforeEI),'INIT32 to EI RAM');
  const boundary=enterBiosVdpInterruptBoundary(memory,beforeEi);
  assert.equal(boundary.pc,0x058a);assert.equal(boundary.iff1,true);assert.equal(boundary.iff2,true);
  // CPU hardware acceptance is external: check WebMSX really stacked $058A,
  // and compare only the state before that push (do not suppress its IRQ).
  assert.equal(row.irqEntry.pc,0x0038);assert.equal(row.irqEntry.iff1,false);
  assert.equal(row.irqEntry.sp,(boundary.sp-2)&0xffff);
  assert.equal(row.afterIRQ[row.irqEntry.sp-0x8000] | (row.afterIRQ[row.irqEntry.sp+1-0x8000]<<8),boundary.pc);
  for(const name of ['a','f','bc','de','hl'])assert.equal(boundary[name],row.irqEntry[name],name);
  memory.write(row.irqEntry.sp,boundary.pc&255);memory.write(row.irqEntry.sp+1,boundary.pc>>>8);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterIRQ),'RAM after real IRQ acceptance');
  // The IRQ handler itself is still native; resume JS using its resulting RAM and CPU state.
  memory.buffer(0x8000,0x8000).set(row.afterReturn);
  let resumed=resumeBiosScreenRegisterWrite(memory,row.returnRegs);
  resumed=resumeBiosInit32AfterBlank(memory,resumed);
  assert.deepEqual(resumed,row.resumeRegs,'INIT32 registers after real IRQ');
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterResume),'INIT32 RAM after real IRQ');
  resumed=continueBiosInit32ColorToEi(memory,resumed,vdp);
  for(const name of ['pc','sp','a','f','bc','de','hl','iff1'])assert.equal(resumed[name],row.colorRegs[name],`INIT32 color write ${name}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterColor),'INIT32 color write RAM');
  assert.deepEqual(vdp.state.registers,row.vdpRegs,'INIT32 VDP registers');
  resumed=enterBiosVdpInterruptBoundary(memory,resumed);resumed=resumeBiosScreenRegisterWrite(memory,resumed);
  resumed=beginBiosScreenColorFill(memory,resumed,vdp);resumed=enterBiosScreenColorFillBoundary(memory,resumed);for(let n=0;n<32;n++)resumed=stepBiosScreenColorFill(memory,resumed,vdp);
  for(const name of ['pc','sp','a','f','bc','de','hl','iff1'])assert.equal(resumed[name],row.fillRegs[name],`INIT32 fill ${name}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterFill),'INIT32 fill RAM');assert.deepEqual(vdp.vram,Uint8Array.from(row.fillVram),'INIT32 fill VRAM');assert.deepEqual(vdp.state,row.fillVdp,'INIT32 fill VDP state');
  resumed=beginBiosScreenNameClear(memory,resumed,vdp);resumed=enterBiosScreenColorFillBoundary(memory,resumed);for(let n=0;n<768;n++)resumed=stepBiosScreenColorFill(memory,resumed,vdp);
  for(const name of ['pc','sp','a','f','bc','de','hl','iff1'])assert.equal(resumed[name],row.nameRegs[name],`name clear ${name}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterName),'name clear RAM');assert.deepEqual(vdp.vram,Uint8Array.from(row.nameVram),'name clear VRAM');assert.deepEqual(vdp.state,row.nameVdp,'name clear VDP state');
  resumed=initializeBiosScreenCursor(memory,resumed);for(const name of ['pc','sp','a','f','bc','de','hl','iff1'])assert.equal(resumed[name],row.cursorRegs[name],`cursor ${name}`);assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterCursor),'cursor RAM');
 }
 console.log(`BASIC boot INIT32 → real VDP IRQ → native return → JS resume, color-table fill, name-table clear and cursor initialization: ${rows.length} cases matched; empty hooks prepared, IRQ handler and timing remain native; subsequent IRQ suppressed`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
