import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { popDeClearAndReturn } from '../../src/rom/pop-de-clear-return.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res)=>{ if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html); });
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const page=await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const rows=await page.evaluate(({expected})=>{
    const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x695a;i<=0x695c;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
    const rows=[];
    for(const sp of [0xfffc,0xfffd,0xfffe,0xffff,0x0000,0x0001]) for(const flags of [0,0xff]) {
      for(const [a,v] of [[0xfffc,0x34],[0xfffd,0x12],[0xfffe,0x78]])bus.write(a,v);
      const addresses=Array.from({length:4},(_,i)=>(sp+i)&0xffff), bytes=addresses.map(a=>bus.read(a));
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      const target=bytes[2]|bytes[3]<<8;
      cpu.reset();cpu.eval(`PC=0x695a; SP=${sp}; HL=0xe100; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===target&&cpu.eval('T')<=0)&&cycles++<5000)cpu.busClockPulsesZ80(1);
      if(cycles>=5000)throw new Error(`POP DE did not return from SP ${sp.toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++)if(bus.read(0xc000+i)!==before[i])changes.push(0xc000+i);
      rows.push({sp,addresses,bytes,pc:cpu.eval('PC'),outSp:cpu.eval('SP'),a:cpu.eval('A'),f:cpu.eval('F'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),hl:cpu.eval('HL'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),changes});
    }
    return rows;
  },{expected:Array.from(rom)});
  for(const row of rows){const memory=new Memory();for(let i=0;i<4;i++)memory.write(row.addresses[i],row.bytes[i]);assert.deepEqual(popDeClearAndReturn(memory,row.sp),{de:row.de,pc:row.pc,sp:row.outSp,a:row.a,f:row.f},`SP=${row.sp.toString(16)}`);assert.deepEqual([row.bc,row.hl,row.ix,row.iy],[0x1234,0xe100,0x9abc,0xdef0]);assert.deepEqual(row.changes,[]);}
  console.log(`ROM $695A: ${rows.length} wrap cases matched WebMSX mapped stack, registers and RAM; IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
