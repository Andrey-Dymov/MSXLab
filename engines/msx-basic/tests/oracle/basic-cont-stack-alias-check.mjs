import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicContTron } from '../../src/rom/basic-cont-tron.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const rows=await page.evaluate(({expected})=>{
    const machine=WMSX.room.machine; machine.userPause(true,false); const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x6424;i<=0x6437;i++) if(bus.read(i)!==expected[i]) throw new Error('Different mapped CONT ROM');
    const result=[];
    for(const sp of [0xf000,0xf41b,0xf41c,0xf41d,0xf41e,0xf6bd,0xf6be,0xf6bf,0xf6c0,0xf6c1]) for(const oldtxt of [0,1,0x55aa,0xffff]) for(const flags of [0,0xff]) {
      bus.write(sp,0x23);bus.write(sp+1,0xc1);
      bus.write(0xf6be,0x34);bus.write(0xf6bf,0x12);bus.write(0xf6c0,oldtxt&255);bus.write(0xf6c1,oldtxt>>>8);bus.write(0xf41c,0x78);bus.write(0xf41d,0x56);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      const saved=bus.read(0xf6c0)|(bus.read(0xf6c1)<<8),oldlin=bus.read(0xf6be)|(bus.read(0xf6bf)<<8);
      const byteAfter = address => address===0xf41c?(oldlin&255):address===0xf41d?(oldlin>>>8):bus.read(address);
      const target=saved===0?0x406f:byteAfter(sp)|(byteAfter((sp+1)&65535)<<8);
      cpu.reset();cpu.eval(`PC=0x6424; SP=${sp}; HL=0xe200; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0; while(!(cpu.eval('PC')===target&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`CONT timeout ${sp.toString(16)} → ${target.toString(16)}`);
      const changes=[];for(let i=0;i<before.length;i++){let value=bus.read(0xc000+i);if(value!==before[i])changes.push([i,value]);}
      result.push({sp,flags,oldtxt,before,changes,pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),outsp:cpu.eval('SP'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return result;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const actual=stepBasicContTron(memory,{pc:0x6424,sp:row.sp,a:0xa5,f:row.flags,bc:0x1234,de:0x5678,hl:0xe200});
    assert.deepEqual(actual,{pc:row.pc,a:row.a,f:row.f,bc:row.bc,de:row.de,hl:row.hl,sp:row.outsp},`SP=${row.sp.toString(16)}, OLDTXT=${row.oldtxt.toString(16)}, flags=${row.flags}`);
    assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
    const expected=Uint8Array.from(row.before);for(const [i,value] of row.changes)expected[i]=value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');
  }
  console.log(`ROM CONT $6424: ${rows.length} cases; stack overlaps OLDLIN/OLDTXT/CURLIN, registers and 16 KiB RAM compared; IRQ disabled`);
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
