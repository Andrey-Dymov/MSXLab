import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { enterBiosKeyInterrupt } from '../../src/core/bios-keyint-entry.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [a,b] of [[0x0038,0x003a],[0x0c3c,0x0c4e]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`BIOS differs at $${p.toString(16)}`);
  const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const rows=[];
  for(const entry of [0x0038,0x0c3c])for(const value of [0,0x55,0xff])for(const flags of [0,0x55,0xff]){
   for(let p=0xc000;p<0xffff;p++)bus.write(p,value);const sp=0xf000,before=snapshot();cpu.reset();
   cpu.eval(`PC=${entry}; SP=${sp}; HL=0x3456; B=0x12; C=0x34; DE=0xabcd; A=${value}; F=${flags}; AF2=0xa1b2; BC2=0xc3d4; DE2=0xe5f6; HL2=0x789a; IX=0x1357; IY=0x2468; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('PC')===0xfd9a&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw Error(`KEYINT timeout ${cpu.eval('PC').toString(16)}`);
   rows.push({entry,value,flags,sp,before,after:snapshot(),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),af2:cpu.eval('AF2'),bc2:cpu.eval('BC2'),de2:cpu.eval('DE2'),hl2:cpu.eval('HL2'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),iff1:!!cpu.eval('IFF1')}});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of cases){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:row.entry,sp:row.sp,hl:0x3456,de:0xabcd,bc:0x1234,a:row.value,f:row.flags,af2:0xa1b2,bc2:0xc3d4,de2:0xe5f6,hl2:0x789a,ix:0x1357,iy:0x2468,iff1:false};const actual=enterBiosKeyInterrupt(memory,input);
  assert.deepEqual(actual,row.regs,`registers entry=${row.entry} flags=${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM entry=${row.entry} flags=${row.flags}`);
 }
 console.log(`MSX1 BIOS KEYINT entry $0038/$0C3C→H.KEYI $FD9A: ${cases.length} cases matched WebMSX main/alternate registers, IX/IY and 16 KiB RAM; begins after hardware IRQ acceptance, hook/VDP and timing remain boundaries`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
