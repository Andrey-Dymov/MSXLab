import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { VdpVram } from '../../src/core/vdp-vram.mjs';
import { beginBiosScreenColorFill, enterBiosScreenColorFillBoundary, stepBiosScreenColorFill } from '../../src/core/bios-screen-color-fill.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus'),vdp=machine.vdp;
  for(const [a,b] of [[0x0802,0x0823],[0x07df,0x07eb]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`ROM mismatch ${p.toString(16)}`);
  const rows=[];for(const color of [0,1,7,15,127,255])for(const addr of [0,0x2000,0x3ff0])for(const flags of [0,0x40]){
   vdp.eval('for(let i=0;i<0x4000;i++)vram[i]=(i*17+3)&255;register.fill(0);status.fill(0);vramPointer=0;dataFirstWrite=null;dataPreRead=0;');vdp.input99();
   bus.write(0xf3e9,color);bus.write(0xf3ea,(color*7)&255);bus.write(0xf3bf,addr&255);bus.write(0xf3c0,addr>>>8);bus.write(0xf000,flags);bus.write(0xf001,0x55);bus.write(0xf002,0x23);bus.write(0xf003,0xc1);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   cpu.reset();cpu.eval('PC=0x0802; SP=0xf000; HL=0x1234; B=0x56; C=0x78; DE=0xe200; A=0xaa; F=0x03; IFF1=0; INT=1; ackINT=false; T=-1;');
   const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')});
   const stop=flags&0x40?0x07ea:0xc123;let cycles=0;while(!(cpu.eval('PC')===stop&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);if(cycles>=100000)throw Error('timeout to first stop');
   const mid=regs(),midRam=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   if(flags&0x40){cycles=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<1000000){cpu.eval('ackINT=false; INT=1');cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error(`timeout fill pc=${cpu.eval('PC').toString(16)} sp=${cpu.eval('SP').toString(16)} iff=${cpu.eval('IFF1')} int=${cpu.eval('INT')}`);}
   rows.push({flags,before,mid,midRam,end:regs(),endRam:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),vram:vdp.eval('vram.slice(0,0x4000)'),vdpState:{pointer:vdp.eval('vramPointer'),first:vdp.eval('dataFirstWrite'),preRead:vdp.eval('dataPreRead'),registers:vdp.eval('register.slice(0,8)')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const vdp=new VdpVram();for(let i=0;i<0x4000;i++)vdp.writeVram(i,(i*17+3)&255);
  let s=beginBiosScreenColorFill(memory,{pc:0x0802,sp:0xf000,hl:0x1234,de:0xe200,bc:0x5678,a:0xaa,f:3,iff1:false,iff2:false},vdp);
  for(const k of Object.keys(row.mid))assert.equal(s[k],row.mid[k],`mid ${k}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.midRam),'mid RAM');
  if(row.flags&0x40){s=enterBiosScreenColorFillBoundary(memory,s);for(let n=0;n<32;n++)s=stepBiosScreenColorFill(memory,s,vdp);}
  for(const k of Object.keys(row.end))assert.equal(s[k],row.end[k],`end ${k}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.endRam),'end RAM');assert.deepEqual(Array.from(vdp.vram),Array.from(row.vram),'VRAM');assert.deepEqual(vdp.state,row.vdpState,'VDP state');
 }
 console.log(`MSX1 BIOS SCREEN color fill $0802–$0823: ${rows.length} cases matched, CPU, 16 KiB RAM and VRAM, VDP state; IRQ suppressed, rendering not checked`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
