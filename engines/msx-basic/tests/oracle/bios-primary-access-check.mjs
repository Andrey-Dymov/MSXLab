import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { PrimarySlots } from '../../src/core/primary-slots.mjs';
import { executePrimarySlotAccess } from '../../src/core/bios-primary-access.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=[];for(const entry of [0xf380,0xf385])for(const hl of [0x0123,0x4234,0x8567,0xf456])for(const targetSlot of [0,1,2,3])for(const flag of [0,0xff])cases.push({entry,hl,targetSlot,flag});
 const rows=await page.evaluate(({cases,template})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  const banks=Array.from({length:4},()=>new Uint8Array(65536));
  for(let i=0;i<4;i++){const bytes=banks[i];bus.insertSlot({connect(){},disconnect(){},read(a){return bytes[a];},write(a,v){bytes[a]=v;}},i);}
  return cases.map(({entry,hl,targetSlot,flag})=>{
   for(let i=0;i<4;i++){banks[i].fill(0);banks[i][hl]=(0x31+i*0x21)&255;}banks[3].set(template,0xf380);banks[3][0xf000]=0x57;banks[3][0xf001]=0xd9;
   const old=0xe4,page=hl>>>14,shift=page*2,target=page===3?old:(old&~(3<<shift))|(targetSlot<<shift);
   bus.setPrimarySlotConfig(old);cpu.reset();cpu.eval(`PC=${entry}; SP=0xf000; HL=${hl}; DE=${(old<<8)|0x73}; A=${target}; F=${flag}; B=0x5a; C=0xa5; IFF1=0; ackINT=false; T=-1;`);
   let n=0;while(!(cpu.eval('PC')===0xd957&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error('timeout');
   return {entry,hl,targetSlot,flag,old,target,values:banks.map(b=>b[hl]),selection:bus.getPrimarySlotConfig(),pc:cpu.eval('PC'),sp:cpu.eval('SP'),hlOut:cpu.eval('HL'),de:cpu.eval('DE'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C')};
  });
 },{cases,template:Array.from(rom.subarray(0x7f27,0x7f41))});
 for(const row of rows){const banks=Array.from({length:4},()=>new Memory());for(let i=0;i<4;i++)banks[i].write(row.hl,(0x31+i*0x21)&255);banks[3].buffer(0xf380,26).set(rom.subarray(0x7f27,0x7f41));banks[3].write(0xf000,0x57);banks[3].write(0xf001,0xd9);const bus=new PrimarySlots(banks,row.old);const s=executePrimarySlotAccess(bus,{pc:row.entry,sp:0xf000,hl:row.hl,de:(row.old<<8)|0x73,a:row.target,f:row.flag,bc:0x5aa5});assert.deepEqual(s,{pc:row.pc,sp:row.sp,hl:row.hlOut,de:row.de,a:row.a,f:row.f,bc:row.bc});assert.equal(bus.selection,row.selection);assert.deepEqual(banks.map(b=>b.read(row.hl)),row.values);}
 console.log(`PAL BASIC RAM RDPRIM/WRPRIM templates $7F27–$7F32: ${rows.length} cases matched WebMSX CPU, primary slot selection and physical slot values; unexpanded synthetic RAM slots, interrupts/timing external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
