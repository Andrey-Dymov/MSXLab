import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH); assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_CONTROL_BAR=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(let p=0x5dff;p<=0x5e86;p++)if(bus.read(p)!==expected[p])throw Error('Different mapped ROM');const rows=[];
 for(const [x,y,tx,ty] of [[3,5,4,6],[4,6,3,5],[2,2,2,2],[5,1,2,4]])for(const flags of [0,0x40,0x80,0xc0])for(const angle of [0,1,2,3]){
  const writeWord=(p,v)=>{bus.write(p,v&255);bus.write(p+1,v>>>8);};writeWord(0xfcb7,x);writeWord(0xfcb9,y);bus.write(0xfcbb,flags);bus.write(0xfcbd,angle);bus.write(0xfcbc,4);writeWord(0xf000,0xc123);const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=0x5dff;SP=0xf000;HL=0xe100;B=${tx>>>8};C=${tx&255};DE=${ty};A=0x55;F=${flags};IX=0x9abc;IY=0xdef0;IFF1=0;ackINT=false;T=-1;`);
  const calls=[], bios=[0x5ccd];let cycles=0;while(cycles++<1000000){if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0xc123||pc===0x5ccd)break;if(bios.includes(pc)){calls.push([pc,cpu.eval('A'),cpu.eval('F'),(cpu.eval('B')<<8)|cpu.eval('C'),cpu.eval('DE'),cpu.eval('HL')]);const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read(sp+1)<<8);cpu.eval(`PC=${ret};SP=${sp+2};T=-1;`);continue;}}cpu.busClockPulsesZ80(1);}if(cycles>=1000000)throw Error('Routine timeout');const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([i,value]);}rows.push({x,y,tx,ty,flags,angle,before,changes,calls,a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});}return rows;},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const bios=[0x5ccd];let s={pc:0x5dff,sp:0xf000,hl:0xe100,bc:row.tx,de:row.ty,a:0x55,f:row.flags,ix:0x9abc,iy:0xdef0};const calls=[];for(let i=0;i<256;i++){s=continueBasicExpression(memory,s,{stopAt:[...bios,0xc123]});if(s.pc===0xc123||s.pc===0x5ccd)break;calls.push([s.pc,s.a,s.f,s.bc,s.de,s.hl]);s.pc=memory.read(s.sp)|(memory.read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;}assert.deepEqual(calls,row.calls,`calls ${row.x},${row.y},${row.tx},${row.ty}`);assert.deepEqual(s,{a:row.a,f:row.f,bc:row.bc,de:row.de,hl:row.hl,sp:row.sp,pc:row.pc,ix:row.ix,iy:row.iy});const expected=Uint8Array.from(row.before);for(const [i,v] of row.changes)expected[i]=v;assert.deepEqual(memory.buffer(0xc000,0x4000),expected,'RAM mismatch');}
 console.log(`ROM DRAW vector connected flow: ${rows.length} cases matched, BIOS call trace, registers and 16 KiB RAM; stop before line drawing or at return`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
