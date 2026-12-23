import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBiosKeyInterruptTriggerEvents } from '../../src/core/bios-keyint-trigger-events.mjs';
import { executeBiosKeyInterrupt } from '../../src/core/bios-keyint-chain.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let p=0x0cba;p<=0x0ce7;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
  const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')});
  const rows=[];
  for(let bits=0;bits<32;bits++)for(const flags of [0,0xff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,0x55);
   // The input is the transition mask from the immediately preceding IRQ stage.
   const mask=((bits&1)?1:0)|((bits&2)?0x80:0)|((bits&4)?0x40:0)|((bits&8)?0x20:0)|((bits&16)?0x10:0);
   cpu.reset();cpu.eval(`PC=0x0cba; SP=0xf000; HL=0x3456; B=0x12; C=${mask}; DE=0xabcd; A=${mask}; F=${flags}; IFF1=0; INT=1; ackINT=false; T=-1;`);
   const steps=[];
   for(let stage=0;stage<6;stage++){
    const before=snapshot(),input=regs();let cycles=0;
    while(!([0x0ef1,0x0d12].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
    if(cycles>=100000)throw Error(`timeout bits=${bits} stage=${stage}`);
    const output=regs();steps.push({before,input,after:snapshot(),output});
    if(output.pc===0x0d12)break;
    // Resume exactly where CALL would return; alter flags to verify handling
    // of a caller-supplied event service rather than assuming it preserves them.
    const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read(sp+1)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; F=0x55; T=-1;`);
   } rows.push({bits,flags,steps});
  }return rows;
 },{expected:Array.from(rom)});
 let count=0;
 for(const row of cases)for(const step of row.steps){
  const memory=new Memory();memory.buffer(0xc000,0x4000).set(step.before);
  const actual=stepBiosKeyInterruptTriggerEvents(memory,step.input);
  assert.deepEqual(actual,step.output,`registers ${JSON.stringify([row.bits,row.flags,step.input.pc])}`);
  assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(step.after),'RAM');
  const linked=new Memory();linked.buffer(0xc000,0x4000).set(step.before);
  const result=executeBiosKeyInterrupt(linked,step.input,{triggerEvents:true});
  assert.equal(result.boundary,step.output.pc===0x0ef1?'event-handler':'keyboard-scan');
  assert.deepEqual(result.state,step.output);assert.deepEqual(linked.buffer(0xc000,0x4000),Uint8Array.from(step.after));count++;
 }
 console.log(`PAL BIOS IRQ trigger events $0CBA–$0CE7: ${count} transitions matched WebMSX; event and keyboard scan calls remain external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
