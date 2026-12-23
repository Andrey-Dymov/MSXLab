import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { executeInifnk } from '../../src/core/bios-inifnk.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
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
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [a,b] of [[0x0020,0x0022],[0x146a,0x146f],[0x003e,0x0040],[0x139d,0x1448],[0x7c76,0x7c9f],[0x7d5d,0x7d74],[0x7f27,0x7fb6]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`Mapped ROM mismatch $${p.toString(16)}`);
  const rows=[];
  for(const f of [0,0x55,0xff]) {
   const writable=[];for(let page=0x80;page<=0xff;page++){const p=page<<8,old=bus.read(p);bus.write(p,old^255);const yes=bus.read(p)===(old^255);bus.write(p,old);writable.push(yes);}
   for(let p=0x8000;p<0xffff;p++)bus.write(p,0);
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
   cycles=0;while(!(cpu.eval('PC')===0x7ce1&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`INITIO return timeout at ${cpu.eval('PC').toString(16)}`);
   const afterInitio=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),initioRegs=regs();
   cycles=0;while(!(cpu.eval('PC')===0x006f&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`INIT32 timeout at ${cpu.eval('PC').toString(16)}`);
   const afterINIT32=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),regsINIT32=regs();
   cycles=0;while(!(cpu.eval('PC')===0x7ce4&&cpu.eval('T')<=0)&&cycles++<4000000)cpu.busClockPulsesZ80(1);
   if(cycles>=4000000)throw Error(`INIT32 return timeout at ${cpu.eval('PC').toString(16)}`);
   const afterInit32=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),init32Regs=regs();
   cycles=0;while(!(cpu.eval('PC')===0x0069&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`CLRSPR timeout at ${cpu.eval('PC').toString(16)}`);
   const afterCLRSPR=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),regsCLRSPR=regs();
   cycles=0;while(!(cpu.eval('PC')===0x7ce7&&cpu.eval('T')<=0)&&cycles++<4000000)cpu.busClockPulsesZ80(1);
   if(cycles>=4000000)throw Error(`CLRSPR return timeout at ${cpu.eval('PC').toString(16)}`);
   const afterClrspr=Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),clrsprRegs=regs();
   cycles=0;while(!(cpu.eval('PC')===0x0018&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
   if(cycles>=1000000)throw Error(`first OUTDO timeout at ${cpu.eval('PC').toString(16)}`);
   rows.push({f,writable,before,after,regs:inifnkEntry,biosAfter,biosRegs,afterDCOMPR,regsDCOMPR,afterCompare,compareRegs,afterINITIO,regsINITIO,afterInitio,initioRegs,afterINIT32,regsINIT32,afterInit32,init32Regs,afterCLRSPR,regsCLRSPR,afterClrspr,clrsprRegs,afterOUTDO:Array.from({length:0x8000},(_,i)=>bus.read(0x8000+i)),regsOUTDO:regs(),cycles});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){assert.ok(row.writable.every(Boolean), "expected writable pages $8000–$FF00");const initial=new Uint8Array(0x8000);initial[0x7fff]=0xff;assert.deepEqual(Uint8Array.from(row.before),initial,"fixture must match WebMSX before execution");const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.write(0xffff,0xff);const mapped={read:p=>memory.read(p),write:(p,v)=>{if(p>=0x8000&&p<0xffff)memory.write(p,v)}};
  let s={pc:0x7c76,sp:0xf000,hl:0x1234,de:0x9abc,bc:0x5678,a:0xde,f:row.f},steps=0;
  while(steps++<30000){s=continueBasicExpression(mapped,s);if(s.pc===0x7d60)continue;break;}
  assert.ok(steps<30000);assert.deepEqual(s,row.regs,`registers flags=${row.f}`);assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.after),`memory flags=${row.f}`);
  // Execute the separate MSX1 BIOS service; compare its full effect before continuing.
  const changed=[];for(let i=0;i<row.after.length;i++)if(row.after[i]!==row.biosAfter[i])changed.push(i+0x8000);
  assert.ok(changed.length>0, 'real INIFNK has observable RAM effects');
  s=executeInifnk(mapped,s);
  assert.deepEqual(s,row.biosRegs,`JS INIFNK return registers flags=${row.f}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.biosAfter),`JS INIFNK return memory flags=${row.f}`);
  s=continueBasicExpression(mapped,s);
  assert.deepEqual(s,row.regsDCOMPR,`after real BIOS, DCOMPR registers flags=${row.f}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterDCOMPR),`after real BIOS, DCOMPR memory flags=${row.f}`);
  // Execute JS DCOMPR and check its result against the real BIOS before continuing.
  s=executeDcompr(mapped,s);
  assert.deepEqual(s,row.compareRegs,`JS DCOMPR return registers flags=${row.f}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterCompare),`JS DCOMPR return memory flags=${row.f}`);
  s=continueBasicExpression(mapped,s);
  assert.deepEqual(s,row.regsINITIO,`after real DCOMPR, INITIO registers flags=${row.f}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterINITIO),`after real DCOMPR, INITIO memory flags=${row.f}`);
  // INITIO touches hardware too; RAM/register replay does not validate devices.
  memory.buffer(0x8000,0x8000).set(row.afterInitio);s={...row.initioRegs};
  s=continueBasicExpression(mapped,s);
  assert.deepEqual(s,row.regsINIT32,`after real INITIO, INIT32 registers flags=${row.f}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterINIT32),`after real INITIO, INIT32 memory flags=${row.f}`);
  // INIT32 also changes VDP state, which is not replayed or compared here.
  memory.buffer(0x8000,0x8000).set(row.afterInit32);s={...row.init32Regs};
  s=continueBasicExpression(mapped,s);
  assert.deepEqual(s,row.regsCLRSPR,`after real INIT32, CLRSPR registers flags=${row.f}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterCLRSPR),`after real INIT32, CLRSPR memory flags=${row.f}`);
  // CLRSPR writes VDP; only its observed RAM/register effects are replayed.
  memory.buffer(0x8000,0x8000).set(row.afterClrspr);s={...row.clrsprRegs};
  s=continueBasicExpression(mapped,s);
  assert.deepEqual(s,row.regsOUTDO,`after real CLRSPR, OUTDO registers flags=${row.f}`);
  assert.deepEqual(memory.buffer(0x8000,0x8000),Uint8Array.from(row.afterOUTDO),`after real CLRSPR, OUTDO memory flags=${row.f}`);
 }
 console.log(`ROM BASIC init $7C76→JS INIFNK and DCOMPR, real INITIO, INIT32 and CLRSPR→OUTDO $0018: ${rows.length} cases matched, registers and mapped 32 KiB; zero-RAM fixture checked against WebMSX, pages probed; BIOS and slots preconfigured, INIFNK and DCOMPR implemented in JS; INITIO, INIT32 and CLRSPR RAM/registers replayed; hardware effects not compared`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
