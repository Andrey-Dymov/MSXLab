import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const result=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),psg=machine.psg;
  for(const [a,b] of [[0x003b,0x003d],[0x049d,0x0507],[0x1102,0x1112]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const reset=()=>{for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(15);psg.outputA1(15);psg.outputA0(0);};
  const state=()=>({registers:psg.eval('register.slice()'),selected:psg.eval('registerAddress')});
  reset();const direct=[];
  for(const address of [...Array(16).keys(),16,255])for(const value of [0,0x55,0xff]){psg.outputA0(address);psg.outputA1(value);const observed=psg.inputA2();direct.push({address,value,observed,...state()});}
  reset();for(let p=0x8000;p<0xffff;p++)bus.write(p,0);bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
  cpu.reset();cpu.eval('PC=0x003b; SP=0xf000; HL=0x3456; B=0x12; C=0x34; DE=0x5678; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;');
  let cycles=0;const io=[];while(!(cpu.eval('SP')===0xf002&&cpu.eval('T')<=0)&&cycles++<4000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x1103||pc===0x1107||pc===0x110e)io.push(['write',pc===0x1107?0xa1:0xa0,cpu.eval('A')]);if(pc===0x1112)io.push(['read',0xa2,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
  if(cycles>=4000000)throw Error(`INITIO timeout $${cpu.eval('PC').toString(16)}`);
  return {direct,initio:{io,...state()}};
 },{expected:Array.from(rom)});
 let input=0;const psg=new PsgRegisters({readController:()=>input});
 for(const row of result.direct){psg.write(0xa0,row.address);psg.write(0xa1,row.value);input=row.observed;assert.equal(psg.read(0xa2),row.observed,`read reg ${row.address}`);assert.equal(psg.selected,row.selected);assert.deepEqual(Array.from(psg.registers),row.registers,`registers after ${row.address}:${row.value}`);}
 const pins=[];const initPsg=new PsgRegisters({readController:()=>input,onControllerPin8:(port,value)=>pins.push([port,value])});
 for(const [op,port,value] of result.initio.io){if(op==='write')initPsg.write(port,value);else{input=value;assert.equal(initPsg.read(port),value);}}
 assert.equal(initPsg.selected,result.initio.selected);assert.deepEqual(Array.from(initPsg.registers),result.initio.registers);
 assert.deepEqual(pins,[[0,0],[1,0]]);const noInput=new PsgRegisters();noInput.write(0xa0,14);assert.throws(()=>noInput.read(0xa2),{name:'Error'});
 const selectedPorts=[];const maskCheck=new PsgRegisters({readController:port=>{selectedPorts.push(port);return 0x5a;}});
 for(const [reg,value] of [[0,0xab],[1,0xf2],[6,0xff],[7,0x80],[8,0xff],[11,0x34],[12,0x12],[13,0xff]]){maskCheck.write(0xa0,reg);maskCheck.write(0xa1,value);}
 assert.equal(maskCheck.effective.tonePeriods[0],0x2ab);assert.equal(maskCheck.effective.noisePeriod,31);assert.equal(maskCheck.effective.amplitudes[0],31);assert.equal(maskCheck.effective.envelopePeriod,0x1234);assert.equal(maskCheck.effective.envelopeShape,15);assert.equal(maskCheck.effective.portAOutput,false);assert.equal(maskCheck.effective.portBOutput,true);
 for(const value of [0,0x40]){maskCheck.write(0xa0,15);maskCheck.write(0xa1,value);maskCheck.write(0xa0,14);assert.equal(maskCheck.read(0xa2),0x5a);}assert.deepEqual(selectedPorts,[0,1]);
 console.log(`MSX PSG register state: ${result.direct.length} direct writes and real BIOS INITIO port trace matched WebMSX; reads from controller replayed; no audio/timing or external joystick emulation`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
