import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { executeBasicGraphicsVector } from '../../src/rom/basic-graphics-vector.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
assert.deepEqual(Array.from(rom.subarray(0x7f93,0x7f99)),[0xc3,0,0,0xc3,0,0]);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases=[];for(const pc of [0xf3ec,0xf3ef])for(const target of [0,0x0120,0x1234,0x8000,0xf3f2,0xffff])for(const f of [0,0x01,0x55,0xff])cases.push({pc,target,f});
 const rows=await page.evaluate(({cases,template})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');return cases.map(({pc,target,f})=>{for(let i=0;i<6;i++)bus.write(0xf3ec+i,template[i]);bus.write(pc+1,target&255);bus.write(pc+2,target>>>8);const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=${pc}; SP=0xe000; HL=0x4567; DE=0x89ab; B=0x12; C=0x34; A=0xa5; F=${f}; IX=0x5678; IY=0xabcd; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!(cpu.eval('PC')===target&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error('timeout');return {pc,target,f,before,after:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),out:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),ix:cpu.eval('IX'),iy:cpu.eval('IY')}};});},{cases,template:Array.from(rom.subarray(0x7f93,0x7f99))});
 for(const row of rows){const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);const actual=executeBasicGraphicsVector(memory,{pc:row.pc,sp:0xe000,hl:0x4567,de:0x89ab,bc:0x1234,a:0xa5,f:row.f,ix:0x5678,iy:0xabcd});assert.deepEqual(actual,row.out);assert.deepEqual(Array.from(memory.buffer(0xc000,0x4000)),row.after);}
 // The target may be patched between calls. No cached destination is allowed.
 const memory=new Memory();memory.write(0xf3ec,0xc3);memory.write(0xf3ed,0x34);memory.write(0xf3ee,0x12);assert.equal(executeBasicGraphicsVector(memory,{pc:0xf3ec}).pc,0x1234);memory.write(0xf3ed,0x78);assert.equal(executeBasicGraphicsVector(memory,{pc:0xf3ec}).pc,0x1278);memory.write(0xf3ec,0);assert.throws(()=>executeBasicGraphicsVector(memory,{pc:0xf3ec}),/opcode/);
 console.log(`PAL BASIC RAM graphics vectors MAXUPD/MINUPD $7F93–$7F98: ${rows.length} cases matched WebMSX registers and 16 KiB RAM; target routines, replaced opcode and timing external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
