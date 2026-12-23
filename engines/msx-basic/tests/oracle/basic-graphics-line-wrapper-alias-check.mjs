import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicGraphicsLineWrapper } from '../../src/rom/basic-graphics-line-wrapper.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(let p=0x5902;p<=0x5911;p++)if(bus.read(p)!==expected[p])throw Error('Different mapped ROM');const rows=[];
 for(const sp of [0xf000,0xfcb0,0xfcb2,0xfcb3,0xfcb4,0xfcb5,0xfcb6,0xfcb7,0xfcb8,0xfcba])for(const flags of [0,0xff]){
  for(let i=0;i<16;i++)bus.write(0xfcb0+i,(i*31+17)&255);
  for(let i=0;i<8;i++)bus.write(sp+i,(i*53+29)&255);
  const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=0x5902;SP=${sp};HL=0xe100;B=0x12;C=0x34;DE=0x5678;A=0x55;F=${flags};IX=0x9abc;IY=0xdef0;IFF1=0;ackINT=false;T=-1;`);
  let cycles=0;do{cpu.busClockPulsesZ80(1)}while((cpu.eval('T')>0||(cpu.eval('PC')>=0x5902&&cpu.eval('PC')<=0x5911))&&cycles++<10000);
  if(cycles>=10000)throw Error('Routine timeout');const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([i,value])};rows.push({sp,flags,before,changes,pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),outsp:cpu.eval('SP'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});
 }return rows;},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);const out=stepBasicGraphicsLineWrapper(memory,{pc:0x5902,sp:row.sp,hl:0xe100,bc:0x1234,de:0x5678,a:0x55,f:row.flags});assert.deepEqual(out,{pc:row.pc,sp:row.outsp,hl:row.hl,bc:row.bc,de:row.de,a:row.a,f:row.f},`SP=${row.sp.toString(16)}, F=${row.flags}`);const expected=Uint8Array.from(row.before);for(const [i,v] of row.changes)expected[i]=v;assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);}
 console.log(`ROM LINE wrapper $5902: ${rows.length} cases compared, cursor/stack alias, registers and RAM; IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
