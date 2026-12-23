import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { PrimarySlots } from '../../src/core/primary-slots.mjs';
import { ExpandedSlot } from '../../src/core/expanded-slot.mjs';
import { executeExpandedSlotSelect } from '../../src/core/bios-expanded-select.mjs';
for(const n of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[n]) throw Error(`Missing ${n}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=[];for(const selection of [0,0x55,0xaa,0xff])for(const a of [0,4,8,12,0xff])for(const f of [0,0xff])for(const e of [0,0xa5])cases.push({selection,a,f,e});
 const rows=await page.evaluate(({cases,rom})=>{const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus');const root=new Uint8Array(65536);root.set(rom);bus.insertSlot({connect(){},disconnect(){},read(a){return root[a];},write(a,v){root[a]=v;}},0);const expanded=new wmsx.SlotExpanded();const banks=Array.from({length:4},()=>new Uint8Array(65536));for(let i=0;i<4;i++){const b=banks[i];expanded.insertSubSlot({connect(){},disconnect(){},read(a){return b[a]},write(a,v){b[a]=v}},i);}bus.insertSlot(expanded,3);bus.setPrimarySlotConfig(0xc0);
 return cases.map(c=>{expanded.setSecondarySlotConfig(c.selection);for(const b of banks)b.fill(0);const slot=c.selection>>>6;banks[slot][0xf000]=0x57;banks[slot][0xf001]=0xd9;cpu.reset();cpu.eval(`PC=0x7fcb; SP=0xf000; HL=0x4567; DE=${0x1200|c.e}; A=${c.a}; F=${c.f}; B=0x34; C=0x56; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!(cpu.eval('PC')===0xd957&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error('timeout');return {...c,old:c.selection,inputA:c.a,inputF:c.f,pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),selection:expanded.getSecondarySlotConfig(),writes:banks.map(b=>b[0xffff])};});},{cases,rom:Array.from(rom)});
 for(const row of rows){const banks=Array.from({length:4},()=>new Memory());banks[row.old>>>6].write(0xf000,0x57);banks[row.old>>>6].write(0xf001,0xd9);const expanded=new ExpandedSlot(banks);expanded.write(0xffff,row.old);for(const b of banks)b.write(0xffff,0);const root=new Memory();root.buffer(0,rom.length).set(rom);const bus=new PrimarySlots([root,null,null,expanded],0xc0);const result=executeExpandedSlotSelect(bus,{pc:0x7fcb,sp:0xf000,hl:0x4567,de:0x1200|row.e,bc:0x3456,a:row.inputA,f:row.inputF});assert.deepEqual(result,{pc:row.pc,sp:row.sp,hl:row.hl,de:row.de,bc:row.bc,a:row.a,f:row.f},JSON.stringify(row));assert.equal(expanded.selection,row.selection);assert.deepEqual(banks.map(b=>b.read(0xffff)),row.writes);}
 console.log(`PAL BIOS expanded-slot helper $7FCB–$7FDD: ${rows.length} cases matched WebMSX CPU, stack, secondary selection and intercepted $FFFF writes; IRQ/timing and surrounding read/write patch external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
