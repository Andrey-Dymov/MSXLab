import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
import { executeBiosPsgWrite } from '../../src/core/bios-psg-write.mjs';
import { executeBiosPsgRead } from '../../src/core/bios-psg-read.mjs';
import { stepBasicMotorSound } from '../../src/rom/basic-motor-sound.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const result=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),psg=machine.psg;
  for(const [a,b] of [[0x003b,0x003d],[0x0093,0x0098],[0x049d,0x0507],[0x1102,0x1112],[0x73d8,0x73e3]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`ROM differs at $${p.toString(16)}`);
  for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(15);psg.outputA1(15);psg.outputA0(0);
  for(let p=0xc000;p<0xffff;p++)bus.write(p,0);
  const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')});
  const ram=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const psgstate=()=>({registers:psg.eval('register.slice()'),selected:psg.eval('registerAddress')});
  const calls=[];function callTrace(kind){const before=regs(),beforeRam=ram(),initialSp=cpu.eval('SP'),ret=bus.read(initialSp)|(bus.read(initialSp+1)<<8),io=[];let cycles=0;
   while(!(cpu.eval('PC')===ret&&cpu.eval('SP')===((initialSp+2)&65535)&&cpu.eval('T')<=0)&&cycles++<30000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x1103||pc===0x1107||pc===0x110e)io.push(['write',pc===0x1107?0xa1:0xa0,cpu.eval('A')]);if(pc===0x1112)io.push(['read',0xa2,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
   if(cycles>=30000)throw Error(`PSG BIOS timeout ${kind}`);calls.push({kind,before,beforeRam,after:regs(),afterRam:ram(),io,psg:psgstate()});}
  bus.write(0xf000,0x23);bus.write(0xf001,0xc1);cpu.reset();cpu.eval('PC=0x003b; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0x5678; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;');
  let cycles=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<4000000){if(cpu.eval('T')<=0&&[0x1102,0x110c].includes(cpu.eval('PC'))){callTrace('initio');continue;}cpu.busClockPulsesZ80(1);}if(cycles>=4000000)throw Error('INITIO timeout');
  for(const [reg,value] of [[7,0xff],[8,0xff],[2,0x34]]){
   bus.write(0xf000,0);bus.write(0xf001,reg);bus.write(0xf002,0x23);bus.write(0xf003,0xc1);cpu.reset();cpu.eval(`PC=0x73d8; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=${value}; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;`);
   const before=regs(),beforeRam=ram();cycles=0;while(!(cpu.eval('PC')===0x0093&&cpu.eval('T')<=0)&&cycles++<10000)cpu.busClockPulsesZ80(1);if(cycles>=10000)throw Error('SOUND dispatch timeout');const entry=regs(),entryRam=ram();callTrace('sound');calls.at(-1).sound={before,beforeRam,entry,entryRam};
  }
  for(const reg of [0,2,7,8,11,15,14]){bus.write(0xf000,0x23);bus.write(0xf001,0xc1);cpu.reset();cpu.eval(`PC=0x0096; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=${reg}; F=0x55; IFF1=0; ackINT=false; T=-1;`);callTrace('read');}
  return {calls};
 },{expected:Array.from(rom)});
 let externalInput;const psg=new PsgRegisters({readController:()=>{if(externalInput===undefined)throw Error('External R14 input absent');return externalInput;}});
 for(const row of result.calls){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.beforeRam);let state={...row.before};
  if(row.sound){const start=new Memory();start.buffer(0,0x8000).set(rom);start.buffer(0xc000,0x4000).set(row.sound.beforeRam);let dispatch=stepBasicMotorSound(start,row.sound.before);dispatch=stepBasicMotorSound(start,dispatch);assert.deepEqual(dispatch,row.sound.entry,'SOUND entry registers');assert.deepEqual(start.buffer(0xc000,0x4000),Uint8Array.from(row.sound.entryRam),'SOUND entry RAM');}
  const io=[];const ports={write(port,value){io.push(['write',port,value]);psg.write(port,value);},read(port){const value=psg.read(port);io.push(['read',port,value]);return value;}};
  externalInput=psg.selected===14?row.io.find(x=>x[0]==='read')?.[2]:undefined;
  // RDPSG selects its register only when executed; only R14 is external.
  if((row.kind==='read'&&row.before.a===14)||row.before.pc===0x110c)externalInput=row.io.find(x=>x[0]==='read')?.[2];
  state=row.kind==='read'||row.before.pc===0x110c?executeBiosPsgRead(memory,state,ports):executeBiosPsgWrite(memory,state,ports);delete state.iff2;
  assert.deepEqual(io,row.io,`${row.kind} port events`);assert.deepEqual(state,row.after,`${row.kind} BIOS registers`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.afterRam),`${row.kind} BIOS RAM`);assert.equal(psg.selected,row.psg.selected);assert.deepEqual(Array.from(psg.registers),row.psg.registers,`${row.kind} PSG state`);
 }
 assert.ok(result.calls.filter(x=>x.kind==='initio').length>0);assert.equal(result.calls.filter(x=>x.kind==='sound').length,3);assert.equal(result.calls.filter(x=>x.kind==='read').length,7);
 console.log(`PSG BIOS with register model: ${result.calls.length} real INITIO/SOUND/RDPSG calls matched WebMSX port events, CPU, RAM and PSG registers; only external R14 input supplied from WebMSX; non-PSG BIOS execution captured, no audio/timing`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
