import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { PrimarySlots } from '../../src/core/primary-slots.mjs';
import { beginPrimarySlotCall, finishPrimarySlotCall } from '../../src/core/bios-primary-call.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=[];for(const target of [0xc0,0xd5,0xe4,0xff])for(const flags of [0,1,0x55,0xff])for(const alternate of [0,0xa1b2])cases.push({target,flags,alternate});
 const rows=await page.evaluate(({cases,template})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');const banks=Array.from({length:4},()=>new Uint8Array(65536));for(let i=0;i<4;i++){const bytes=banks[i];bus.insertSlot({connect(){},disconnect(){},read(a){return bytes[a];},write(a,v){bytes[a]=v;}},i);}
  const regs=()=>({pc:cpu.eval('PC'),sp:cpu.eval('SP'),ix:cpu.eval('IX'),a:cpu.eval('A'),f:cpu.eval('F'),af2:cpu.eval('AF2')});
  const run=stop=>{let n=0;while(!(cpu.eval('PC')===stop&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error('timeout');};
  return cases.map(({target,flags,alternate})=>{for(const bank of banks)bank.fill(0);banks[3].set(template,0xf38c);banks[3].set([0x3e,0xc3,0xc9],0xf500);banks[3].set([0x4d,0xe4,0x57,0xd9],0xf000);bus.setPrimarySlotConfig(0xe4);cpu.reset();cpu.eval(`PC=0xf38c; SP=0xf000; IX=0xf500; A=${target}; F=${flags}; AF2=${alternate}; IFF1=0; ackINT=false; T=-1;`);run(0xf500);const begin=regs(),beginSelection=bus.getPrimarySlotConfig(),stack=[banks[3][0xeffe],banks[3][0xefff]];run(0xf392);const returned=regs();run(0xd957);return {target,flags,alternate,begin,beginSelection,stack,returned,end:regs(),endSelection:bus.getPrimarySlotConfig()};});
 },{cases,template:Array.from(rom.subarray(0x7f33,0x7f41))});
 for(const row of rows){const banks=Array.from({length:4},()=>new Memory());banks[3].buffer(0xf38c,14).set(rom.subarray(0x7f33,0x7f41));banks[3].buffer(0xf000,4).set([0x4d,0xe4,0x57,0xd9]);const bus=new PrimarySlots(banks,0xe4);let s=beginPrimarySlotCall(bus,{pc:0xf38c,sp:0xf000,ix:0xf500,a:row.target,f:row.flags,af2:row.alternate});assert.deepEqual(s,row.begin);assert.equal(bus.selection,row.beginSelection);assert.deepEqual([banks[3].read(0xeffe),banks[3].read(0xefff)],row.stack);s={...s,a:0xc3,pc:0xf392,sp:0xf000};assert.deepEqual(s,row.returned);s=finishPrimarySlotCall(bus,s);assert.deepEqual(s,row.end);assert.equal(bus.selection,row.endSelection);}
 console.log(`PAL BASIC RAM CLPRIM/CLPRM1 templates $7F33–$7F40: ${rows.length} cases matched WebMSX registers, stack and primary slot selection; invoked routine, expanded slots, interrupts and timing external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
