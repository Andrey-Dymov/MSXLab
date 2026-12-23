import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicTrapStatements } from '../../src/rom/basic-trap-statements.mjs';
import { stepBasicKeyTraps } from '../../src/rom/basic-key-traps.mjs';
import { controlBasicTrap } from '../../src/rom/basic-trap-control.mjs';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[key])throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(const [lo,hi] of [[0x77a5,0x77d3],[0x77fe,0x780f],[0x631b,0x633d]])for(let p=lo;p<=hi;p++)if(bus.read(p)!==expected[p])throw Error(`ROM mismatch ${p.toString(16)}`);let rows=[];
 for(const entry of [0x77a5,0x77ab,0x77b9,0x77c6])for(const token of [0x95,0xeb,0x90,0x55])for(const flags of [0,0xff])for(const old of [0,1,5,7]){
  const sp=0xf000,hl=0xe100,de=2;bus.write(sp,0x23);bus.write(sp+1,0xc1);for(let p=0xfc60;p<=0xfc80;p++)bus.write(p,old);bus.write(0xfbd8,3);
  const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=${entry}; SP=${sp}; HL=${hl}; DE=${de}; B=0x12; C=0x34; A=${token}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
  let cycles=0;while(!([0x77e2,0x4055].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);if(cycles>=100000)throw Error(`timeout ${entry.toString(16)} ${cpu.eval('PC').toString(16)}`);
  const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([i,value])};rows.push({entry,token,flags,old,before,changes,pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),iff1:!!cpu.eval('IFF1')});
 }return rows},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let s={pc:row.entry,a:row.token,f:row.flags,bc:0x1234,de:2,hl:0xe100,sp:0xf000,iff1:false};for(let i=0;i<8&&![0x77e2,0x4055].includes(s.pc);i++){if([0x77a5,0x77ab,0x77b9,0x77c6,0x77cf,0x77d2].includes(s.pc))s=stepBasicTrapStatements(memory,s);else if(s.pc===0x77fe)s=stepBasicKeyTraps(memory,s);else if([0x631b,0x632b,0x6331].includes(s.pc))s=controlBasicTrap(memory,s);else throw Error(`Unexpected JS PC ${s.pc.toString(16)}`)}delete s.iff2;assert.deepEqual(s,{pc:row.pc,a:row.a,f:row.f,bc:row.bc,de:row.de,hl:row.hl,sp:row.sp,iff1:row.iff1});let expected=Uint8Array.from(row.before);for(const [i,v] of row.changes)expected[i]=v;assert.deepEqual(memory.buffer(0xc000,0x4000),expected)}
 console.log(`ROM BASIC event trap $77a5–$77d3: ${rows.length} connected cases matched registers and RAM; real interrupts excluded`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
