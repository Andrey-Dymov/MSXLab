import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { exchangeGraphicsX } from '../../src/rom/exchange-graphics-x.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
 const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let i=0x589b;i<=0x58a6;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');const rows=[];
  for(const sp of [0xfcb0,0xfcb1,0xfcb2,0xfcb3,0xfcb4,0xfcb5,0xfcb6,0xfcb7,0xfcb8,0xfcb9])for(const bc of [0,0x1234,0xffff])for(const flags of [0,0xff]){
   bus.write(0xfcb3,0x78);bus.write(0xfcb4,0x56);bus.write(sp,0x23);bus.write(sp+1,0xc1);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   cpu.reset();cpu.eval(`PC=0x589b; SP=${sp}; HL=0x7654; B=${bc>>>8}; C=${bc&255}; DE=0x4321; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('PC')===0x58a6&&cpu.eval('T')<=0)&&cycles++<5000)cpu.busClockPulsesZ80(1);
   if(cycles>=5000)throw new Error('Exchange did not reach RET');
   do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('SP')===((sp+2)&65535)&&cpu.eval('T')<=0)&&cycles++<10000);
   if(cycles>=10000)throw new Error('Exchange did not return');
   const changes=[];for(let i=0;i<before.length;i++){let v=bus.read(0xc000+i);if(v!==before[i])changes.push([0xc000+i,v]);}
   rows.push({sp,bc,flags,before,changes,a:cpu.eval('A'),f:cpu.eval('F'),outBc:(cpu.eval('B')<<8)|cpu.eval('C'),hl:cpu.eval('HL'),outSp:cpu.eval('SP'),pc:cpu.eval('PC'),de:cpu.eval('DE'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return rows;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);const actual=exchangeGraphicsX(memory,{sp:row.sp,bc:row.bc,hl:0x7654,a:0xa5,f:row.flags});assert.deepEqual(actual,{a:row.a,f:row.f,bc:row.outBc,hl:row.hl,sp:row.outSp,pc:row.pc},`SP=${row.sp.toString(16)}`);assert.deepEqual([row.de,row.ix,row.iy],[0x4321,0x9abc,0xdef0]);const after=Uint8Array.from(row.before);for(const [a,v] of row.changes)after[a-0xc000]=v;assert.deepEqual(memory.buffer(0xc000,0x4000),after,`RAM SP=${row.sp.toString(16)}`);}
 console.log(`ROM $589B: ${rows.length} GXPOS/stack alias cases matched WebMSX; IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
