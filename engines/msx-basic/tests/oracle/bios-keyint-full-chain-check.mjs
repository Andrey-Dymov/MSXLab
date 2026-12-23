// WebMSX exposes only IFF1; separate IFF2 is checked in bios-keyint-iff.test.mjs.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { executeBiosKeyInterrupt } from '../../src/core/bios-keyint-chain.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [a,b] of [[0x38,0x3a],[0x0c3c,0x0c8f],[0x113b,0x1149],[0x1470,0x1476]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),af2:cpu.eval('AF2'),bc2:cpu.eval('BC2'),de2:cpu.eval('DE2'),hl2:cpu.eval('HL2'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),iff1:!!cpu.eval('IFF1')});const rows=[];
  for(const value of [0,0x55,0xff])for(const flags of [0,0x55,0xff])for(const mask of [0,1,7]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,value);bus.write(0xfd9a,0xc9);bus.write(0xfd9f,0xc9);bus.write(0xfb3f,mask);bus.write(0xfca2,2);bus.write(0xfca3,0);for(let n=0;n<3;n++){bus.write(0xfb41+n*37,2);bus.write(0xfb42+n*37,0);}const sp=0xf000;bus.write(sp,0x34);bus.write(sp+1,0x12);const before=snapshot();cpu.reset();
   machine.vdp.eval(`F=1; spritesCollided=0; spritesInvalid=-1; spritesMaxComputed=0; register[15]=0;`);
   cpu.eval(`PC=0x38; SP=${sp}; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=${value}; F=${flags}; AF2=0xa1b2; BC2=0xc3d4; DE2=0xe5f6; HL2=0x789a; IX=0x1357; IY=0x2468; IFF1=0; INT=1; ackINT=false; T=-1;`);
   let cycles=0,status=-1;while(!(cpu.eval('PC')===0x0c90&&cpu.eval('T')<=0)&&cycles++<100000){if(cpu.eval('PC')===0x0c56&&cpu.eval('T')<=0)status=cpu.eval('A');cpu.eval('ackINT=false; INT=1');cpu.busClockPulsesZ80(1);}
   if(cycles>=100000)throw Error(`IRQ return timeout ${cpu.eval('PC').toString(16)}`);rows.push({value,flags,status,mask,sp,before,after:snapshot(),regs:regs()});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let s={pc:0x38,sp:row.sp,hl:0x3456,de:0xabcd,bc:0x1234,a:row.value,f:row.flags,af2:0xa1b2,bc2:0xc3d4,de2:0xe5f6,hl2:0x789a,ix:0x1357,iy:0x2468,iff1:false};
  let result=executeBiosKeyInterrupt(memory,s,{readStatus:()=>row.status,ports:{}});assert.equal(result.boundary,'H.KEYI');s=result.state;assert.equal(memory.read(s.pc),0xc9);s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&0xffff)<<8);s.sp=(s.sp+2)&0xffff;
  result=executeBiosKeyInterrupt(memory,s,{readStatus:()=>row.status,ports:{}});assert.equal(result.boundary,'H.TIMI');s=result.state;assert.equal(memory.read(s.pc),0xc9);s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&0xffff)<<8);s.sp=(s.sp+2)&0xffff;
  result=executeBiosKeyInterrupt(memory,s,{readStatus:()=>row.status,ports:{}});assert.equal(result.boundary,'keyboard-handler');s=result.state;
  assert.deepEqual(Object.fromEntries(Object.entries(s).filter(([key])=>key!=='iff2')),row.regs,`registers value=${row.value} flags=${row.flags} status=${row.status}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM value=${row.value} flags=${row.flags} status=${row.status}`);
 }
 console.log(`MSX1 BIOS VDP IRQ entry → H.KEYI/H.TIMI → timer → music → keyboard boundary: ${cases.length} cases matched WebMSX; status supplied from WebMSX, hooks RET, no nested IRQ, non-expiring voices; keyboard and timing remain boundaries`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
