import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
import { executeInitioPrefix } from '../../src/core/bios-initio-prefix.mjs';
import { clearInitioMusicState } from '../../src/core/bios-initio-music-clear.mjs';
import { executeInitioQueueStart } from '../../src/core/bios-initio-queue-start.mjs';
import { executeInitioQueueFinish } from '../../src/core/bios-initio-queue-finish.mjs';
import { executeBiosRestoreRegisters } from '../../src/core/bios-restore-registers.mjs';
import { executeBiosInitio } from '../../src/core/bios-initio.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),psg=machine.psg;
  for(const [a,b] of [[0x003b,0x003d],[0x08da,0x08de],[0x049d,0x050d],[0x1102,0x1112],[0x1477,0x1489],[0x14da,0x14ea],[0x1504,0x150f]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const entry of [0x003b,0x049d])for(const value of [0,0x55,0xff])for(const flags of [0,0x55,0xff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,value);bus.write(0xf3f3,0);bus.write(0xf3f4,0xe2);bus.write(0xf000,0x23);bus.write(0xf001,0xc1);for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(15);psg.outputA1(15);psg.outputA0(0);
   const before=snapshot(),sp=0xf000;cpu.reset();cpu.eval(`PC=${entry}; SP=${sp}; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=${value}; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;const io=[];while(!(cpu.eval('PC')===0x04bd&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if([0x1103,0x1107,0x110e,0x04bb].includes(pc))io.push(['write',pc===0x1107?0xa1:pc===0x04bb?0x90:0xa0,cpu.eval('A')]);if(pc===0x1112)io.push(['read',0xa2,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
   if(cycles>=100000)throw Error(`INITIO prefix timeout ${cpu.eval('PC').toString(16)}`);
   const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')});
   const after=snapshot(),prefixRegs=regs(),psgState=psg.eval('register.slice()');
   cycles=0;while(!(cpu.eval('PC')===0x04d3&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw Error(`INITIO music clear timeout ${cpu.eval('PC').toString(16)}`);
   const afterClear=snapshot(),clearRegs=regs(),queueIo=[];
   cycles=0;while(!(cpu.eval('PC')===0x04e2&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x1103||pc===0x1107)queueIo.push(['write',pc===0x1107?0xa1:0xa0,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
   if(cycles>=100000)throw Error(`INITIO queue timeout ${cpu.eval('PC').toString(16)}`);
   const afterQueue=snapshot(),queueRegs=regs(),queuePsg=psg.eval('register.slice()'),finishIo=[],iterations=[];
   for(let iteration=0;iteration<3;iteration++){
    cycles=0;while(!((cpu.eval('PC')===0x04d3||cpu.eval('PC')===0x08da)&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x1103||pc===0x1107)finishIo.push(['write',pc===0x1107?0xa1:0xa0,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
    if(cycles>=100000)throw Error(`INITIO queue finish timeout ${cpu.eval('PC').toString(16)}`);
    const finished={regs:regs(),ram:snapshot()};iterations.push({finished});
    if(cpu.eval('PC')===0x08da)break;
    cycles=0;while(!(cpu.eval('PC')===0x04e2&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x1103||pc===0x1107)finishIo.push(['write',pc===0x1107?0xa1:0xa0,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
    if(cycles>=100000)throw Error(`INITIO next queue timeout ${cpu.eval('PC').toString(16)}`);
    iterations.at(-1).next={regs:regs(),ram:snapshot()};
   }
   if(cpu.eval('PC')!==0x08da||iterations.length!==3)throw Error('INITIO expected three queues');
   cycles=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<10000)cpu.busClockPulsesZ80(1);
   if(cycles>=10000)throw Error(`INITIO return timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({entry,value,flags,sp,before,after,io,regs:prefixRegs,afterClear,clearRegs,psg:psgState,queueIo,afterQueue,queueRegs,queuePsg,finishIo,iterations,finalRegs:regs(),finalRam:snapshot(),finalPsg:psg.eval('register.slice()'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:row.entry,sp:row.sp,hl:0x3456,de:0xabcd,bc:0x1234,a:row.value,f:row.flags,iff1:false};const io=[];const inputValue=row.io.find(x=>x[0]==='read')[2];const psg=new PsgRegisters({readController:()=>inputValue});const ports={write(port,value){io.push(['write',port,value]);if(port!==0x90)psg.write(port,value);},read(port){const value=psg.read(port);io.push(['read',port,value]);return value;}};const actual=executeInitioPrefix(memory,input,ports);delete actual.iff2;
  assert.deepEqual(io,row.io,`port events entry=${row.entry} flags=${row.flags}`);assert.deepEqual(actual,row.regs,`registers entry=${row.entry} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM entry=${row.entry} flags=${row.flags}`);assert.deepEqual(Array.from(psg.registers),row.psg);assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);const clear=clearInitioMusicState(memory,actual);assert.deepEqual(clear,row.clearRegs,'music clear registers');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.afterClear),'music clear RAM');io.length=0;const queue=executeInitioQueueStart(memory,clear,ports);delete queue.iff2;assert.deepEqual(queue,row.queueRegs,'queue registers');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.afterQueue),'queue RAM');assert.deepEqual(io,row.queueIo,'queue port writes');assert.deepEqual(Array.from(psg.registers),row.queuePsg,'queue PSG registers');io.length=0;let state=queue;for(const stage of row.iterations){state=executeInitioQueueFinish(memory,state,ports);delete state.iff2;assert.deepEqual(state,stage.finished.regs,'queue finish registers');{const actual=memory.buffer(0xc000,0x4000);const diffs=[];for(let i=0;i<actual.length;i++)if(actual[i]!==stage.finished.ram[i])diffs.push([(i+0xc000).toString(16),actual[i],stage.finished.ram[i]]);assert.deepEqual(diffs,[],'queue finish RAM');}if(stage.next){state=executeInitioQueueStart(memory,state,ports);delete state.iff2;assert.deepEqual(state,stage.next.regs,'next queue registers');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(stage.next.ram),'next queue RAM');}}assert.deepEqual(io,row.finishIo,'remaining PSG writes');assert.deepEqual(Array.from(psg.registers),row.finalPsg,'final PSG registers');state=executeBiosRestoreRegisters(memory,state);assert.deepEqual(state,row.finalRegs,'INITIO return registers');assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.finalRam),'INITIO return RAM');const combinedMemory=new Memory();combinedMemory.buffer(0,0x8000).set(rom);combinedMemory.buffer(0xc000,0x4000).set(row.before);const combinedPsg=new PsgRegisters({readController:()=>inputValue}),combinedIo=[];const combinedPorts={write(port,value){combinedIo.push(['write',port,value]);if(port!==0x90)combinedPsg.write(port,value);},read(port){const value=combinedPsg.read(port);combinedIo.push(['read',port,value]);return value;}};const combined=executeBiosInitio(combinedMemory,input,combinedPorts);delete combined.iff2;assert.deepEqual(combined,row.finalRegs,'combined INITIO registers');assert.deepEqual(combinedMemory.buffer(0xc000,0x4000),Uint8Array.from(row.finalRam),'combined INITIO RAM');assert.deepEqual(combinedIo,[...row.io,...row.queueIo,...row.finishIo],'combined INITIO port events');assert.deepEqual(Array.from(combinedPsg.registers),row.finalPsg,'combined INITIO PSG');
 }
 console.log(`MSX1 BIOS INITIO prefix $003B/$049D→return $C123: ${cases.length} cases matched WebMSX CPU, ports, PSG registers and 16 KiB RAM; R14 external input replayed, printer modeled as port event, BIOS return executed, no device timing`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
