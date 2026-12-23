import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicBinaryLoadSave } from '../../src/rom/basic-binary-load-save.mjs';
import { getBasicCharacter } from '../../src/rom/get-basic-character.mjs';
import { checkBasicSyntaxCharacter } from '../../src/rom/basic-syntax-character.mjs';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
 const { chromium }=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
 const page=await browser.newPage(); await page.goto(`http://127.0.0.1:${server.address().port}/`);
 await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [lo,hi] of [[0x6ec9,0x6ef3],[0x558c,0x5596],[0x4666,0x46e7]])for(let a=lo;a<=hi;a++)if(bus.read(a)!==expected[a])throw new Error(`Different mapped ROM at ${a.toString(16)}`);
  const results=[];
  for(const text of ['', ',R', ',R,', ',X', 'X', ','])for(const device of [0xff12,0x0012])for(const flags of [0,0xff]){
   const stack=0xf000,hl=0xe200;for(let i=0;i<32;i++)bus.write(hl+i,0);for(let i=0;i<text.length;i++)bus.write(hl+i,text.charCodeAt(i));bus.write(0xff48,0xc9);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   cpu.reset();cpu.eval(`PC=0x6ec9; SP=${stack}; HL=${hl}; B=0x12; C=0x34; DE=${device}; IX=0x9abc; IY=0xdef0; A=0x35; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
   const stops=[0x6ee3,0x7014,0x6e6b,0x4055];let cycles=0;while(!(stops.includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
   if(cycles>=100000)throw new Error(`timeout ${text}`);
   const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   results.push({text,device,flags,before,after,actual:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')},ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return results;
 },{expected:Array.from(rom)});
 for(const row of rows){
  const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
  let s={pc:0x6ec9,sp:0xf000,hl:0xe200,bc:0x1234,de:row.device,a:0x35,f:row.flags};
  const stops=new Set([0x6ee3,0x7014,0x6e6b,0x4055]);let steps=0;
  while(!stops.has(s.pc)&&steps++<30){if(s.pc===0x0010)s=getBasicCharacter(memory,s,{advance:true});else if(s.pc===0x0008)s=checkBasicSyntaxCharacter(memory,s);else s=stepBasicBinaryLoadSave(memory,s);}
  assert.ok(steps<30,`JS timeout ${row.text}`);assert.deepEqual(s,row.actual,`BLOAD ${JSON.stringify(row.text)} device ${row.device.toString(16)} flags ${row.flags}`);
  assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);
  const diffs=[];for(let i=0;i<row.after.length;i++)if(memory.read(0xc000+i)!==row.after[i])diffs.push([i+0xc000,memory.read(0xc000+i),row.after[i]]);assert.deepEqual(diffs,[],`RAM ${JSON.stringify(row.text)}`);
 }
 console.log(`BLOAD options $6ec9–$6ef3: ${rows.length} connected cases matched registers and RAM; stop before offset evaluation, cassette and errors`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
