import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { clearBasicTraps } from '../../src/rom/basic-trap-clear.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let i=0x636e;i<=0x6388;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
  const out=[];for(const sp of [0xe000,0xfbcd,0xfbce,0xfbd7,0xfbd8,0xfbd9,0xfc4b,0xfc4c,0xfc98,0xfc99])for(const fill of [0,0x55,0xff])for(const flags of [0,0xff]){
   for(let p=0xfbce;p<=0xfbd8;p++)bus.write(p,fill);for(let p=0xfc4c;p<=0xfc99;p++)bus.write(p,fill);
   bus.write(sp,0x23);bus.write(sp+1,0xc1);const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   cpu.reset();cpu.eval(`PC=0x636e; SP=${sp}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('SP')===((sp+2)&65535)&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw new Error(`trap clear timeout SP=${sp.toString(16)}`);
   const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([i,value]);}
   out.push({sp,fill,flags,before,changes,pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),afterSp:cpu.eval('SP'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return out;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);const actual=clearBasicTraps(memory,{pc:0x636e,sp:row.sp,a:0xa5,f:row.flags,bc:0x1234,de:0x5678,hl:0xe100});
  assert.deepEqual(actual,{pc:row.pc,sp:row.afterSp,a:row.a,f:row.f,bc:row.bc,de:row.de,hl:row.hl},`sp=${row.sp.toString(16)} fill=${row.fill}`);assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
  const expected=Uint8Array.from(row.before);for(const [offset,value] of row.changes)expected[offset]=value;assert.deepEqual(memory.buffer(0xc000,0x4000),expected);
 }
 console.log(`ROM trap clear $636E: ${rows.length} cases compared; stack overlaps cleared tables, IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
