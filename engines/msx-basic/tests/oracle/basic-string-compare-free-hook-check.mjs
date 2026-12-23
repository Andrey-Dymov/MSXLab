import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => { if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html); });
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
 const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);
 await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const cases = [ [[],[]], [[],[1]], [[1],[]], [[65],[65]], [[65],[66]], [[66],[65]], [[65,66],[65,66]], [[65,66],[65]], [[65],[65,66]], [[0,255],[0,254]], [Array(255).fill(42),Array(255).fill(42)], [Array(255).fill(42),[...Array(254).fill(42),43]] ];
 const rows=await page.evaluate(({cases, expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [first,last] of [[0x65c8,0x65f4],[0x67d0,0x67fe],[0x2e79,0x2e7c]])for(let p=first;p<=last;p++)if(bus.read(p)!==expected[p])throw Error('Different mapped ROM at '+p.toString(16));
  const results=[];
  for(const [left,right] of cases)for(const temporary of [false,true])for(const secondTemporary of [false,true])for(const flags of [0,0xff]){
   const word=(p,v)=>{bus.write(p,v);bus.write(p+1,v>>>8)};const descriptor=temporary?(secondTemporary?0xf67d:0xf67a):0xe200, other=secondTemporary?0xf67a:0xe210;
   word(0xf000,other);word(0xf002,0xc123);bus.write(0xf663,3);word(0xf7f8,descriptor);word(0xf678,0xf67a+3*(Number(temporary)+Number(secondTemporary)));word(0xf69b,0xe800);bus.write(0xff9d,0x22);bus.write(0xff9e,0xf0);bus.write(0xff9f,0xe2);bus.write(0xffa0,0xc9);bus.write(0xe2f0,0x5a);bus.write(0xe2f1,0xa5);
   bus.write(descriptor,left.length);word(descriptor+1,0xe800);bus.write(other,right.length);word(other+1,0xe900);
   for(let i=0;i<255;i++){bus.write(0xe800+i,left[i]??0);bus.write(0xe900+i,right[i]??0);}
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   cpu.reset();cpu.eval(`PC=0x65c8; SP=0xf000; HL=0xe200; B=0x12; C=0x34; DE=0x5678; IX=0x9abc; IY=0xdef0; A=0x55; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<500000)cpu.busClockPulsesZ80(1);
   if(cycles>=500000)throw Error(`timeout at ${cpu.eval('PC').toString(16)} temporary=${temporary}`);
   const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   results.push({left,right,temporary,secondTemporary,flags,before,after,regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')},ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return results;
 },{cases,expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const actual=continueBasicExpression(memory,{pc:0x65c8,sp:0xf000,hl:0xe200,bc:0x1234,de:0x5678,a:0x55,f:row.flags},{stopAt:[0xc123],onFreeHook:(mem,state)=>{mem.write(0xe2f0,state.hl&255);mem.write(0xe2f1,state.hl>>>8);}});
  const difference = (() => { const length = Math.min(row.left.length, row.right.length); for (let i=0;i<length;i++) if (row.left[i] !== row.right[i]) return row.left[i] < row.right[i] ? 0xff : 1; return row.left.length === row.right.length ? 0 : row.left.length < row.right.length ? 0xff : 1; })();
  assert.equal(row.regs.a, difference, 'unexpected comparison sign'); assert.notDeepEqual(row.after.slice(0x22f0,0x22f2),[0x5a,0xa5],'machine H_FRET was not executed');
  assert.deepEqual(actual,row.regs,`registers, temporary=${row.temporary}, lengths=${row.left.length}/${row.right.length}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),'RAM mismatch');assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
 }
 console.log(`ROM linked string compare: ${rows.length} cases matched, registers and 16 KiB RAM; permanent and temporary descriptors, lengths up to 255; machine H_FRET stores HL`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
