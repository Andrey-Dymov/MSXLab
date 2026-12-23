import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { VdpVram } from '../../src/core/vdp-vram.mjs';
import { beginBiosInit32 } from '../../src/core/bios-init32-start.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),vdp=machine.vdp;if(!vdp.eval('isV9918'))throw Error('Oracle is not TMS9918');
  for(const [a,b] of [[0x006f,0x0071],[0x0538,0x0563],[0x0577,0x0593]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const vdpState=()=>({pointer:vdp.eval('vramPointer'),first:vdp.eval('dataFirstWrite'),preRead:vdp.eval('dataPreRead'),registers:vdp.eval('register.slice(0,8)')});const rows=[];
  for(const entry of [0x006f,0x0538])for(const value of [0,0x15,0x80])for(const flags of [0,0x15,0x80]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,value);vdp.eval('vram.fill(0); register.fill(0); vramPointer=0; dataFirstWrite=null; dataPreRead=0;');
   const before=snapshot(),sp=0xf000;cpu.reset();cpu.eval(`PC=${entry}; SP=${sp}; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=${value}; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;const io=[];while(!(cpu.eval('PC')===0x07f7&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0x0581||pc===0x0586)io.push([0x99,cpu.eval('A')]);}cpu.busClockPulsesZ80(1);}
   if(cycles>=100000)throw Error(`INIT32 start timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({entry,value,flags,sp,before,after:snapshot(),io,regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')},vdp:vdpState(),vram:vdp.eval('vram.slice(0,0x4000)'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:row.entry,sp:row.sp,hl:0x3456,de:0xabcd,bc:0x1234,a:row.value,f:row.flags,iff1:false};const io=[],vdp=new VdpVram(),ports={write(port,value){io.push([port,value]);vdp.write(port,value)}};const actual=beginBiosInit32(memory,input,ports);delete actual.iff2;
  assert.deepEqual(io,row.io,`port events entry=${row.entry} flags=${row.flags}`);assert.deepEqual(actual,row.regs,`registers entry=${row.entry} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM entry=${row.entry} flags=${row.flags}`);assert.deepEqual(vdp.state,row.vdp);assert.deepEqual(Array.from(vdp.vram),Array.from(row.vram));assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
 }
 console.log(`MSX1 BIOS INIT32 start $006F/$0538→$07F7: ${cases.length} cases matched WebMSX CPU/IFF1, VDP port events/registers and 16 KiB RAM/VRAM; synthetic state, no screen rendering or interrupt delivery`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
