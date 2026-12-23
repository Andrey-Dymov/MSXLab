import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBiosKeyInterruptTriggers } from '../../src/core/bios-keyint-triggers.mjs';
import { executeBiosKeyInterrupt } from '../../src/core/bios-keyint-chain.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH); assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let p=0x0c99;p<=0x0cb9;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
  const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')});
  const rows=[];
  for(const joy0 of [0,0x10,0x20,0x30])for(const joy1 of [0,0x10,0x20,0x30])for(const key of [0,1])for(const previous of [0,0xff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,0x55);bus.write(0xf3e8,previous);cpu.reset();cpu.eval('PC=0x0c99; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=0; F=0x44; IFF1=0; INT=1; ackINT=false; T=-1;');
   const steps=[]; const replies=[joy0,joy1,key];
   for(let stage=0;stage<4;stage++){
    const before=snapshot(),input=regs(),target=stage===3?0x0cba:stage===2?0x1226:0x120c;let cycles=0;
    while(!(cpu.eval('PC')===target&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
    if(cycles>=100000)throw Error(`timeout stage=${stage}`);
    steps.push({before,input,after:snapshot(),output:regs()});
    if(stage<3){const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read(sp+1)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; A=${replies[stage]}; F=0x55; T=-1;`);}
   } rows.push({joy0,joy1,key,previous,steps});
  } return rows;
 },{expected:Array.from(rom)});
 let count=0;
 for(const row of cases)for(const step of row.steps){
  const memory=new Memory();memory.buffer(0xc000,0x4000).set(step.before);
  const actual=stepBiosKeyInterruptTriggers(memory,step.input);
  assert.deepEqual(actual,step.output,`registers ${JSON.stringify([row.joy0,row.joy1,row.key,row.previous,step.input.pc])}`);
  assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(step.after),'RAM');
  const linked=new Memory();linked.buffer(0xc000,0x4000).set(step.before);
  const result=executeBiosKeyInterrupt(linked,step.input,{triggerInputs:true});
  assert.equal(result.boundary,step.output.pc===0x120c?'joystick-read':step.output.pc===0x1226?'keyboard-row-read':'trigger-events');
  assert.deepEqual(result.state,step.output);assert.deepEqual(linked.buffer(0xc000,0x4000),Uint8Array.from(step.after));count++;
 }
 console.log(`PAL BIOS IRQ trigger input $0C99–$0CB9: ${count} cases matched WebMSX; joystick and row callbacks simulated, trigger event handling and actual device reads external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
