import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(let i=0x70d8;i<=0x70fe;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');
  const results=[];for(const [wanted,actual] of [['      ','ABCDEF'],['ABCDEF','ABCDEF'],['ABCDEF','XBCDEF'],['ABCDEF','ABXDEF'],['ABCDEF','ABCDEX'],[' ABCDE',' ABCDE'],[' ABCDE',' XBCDE']])for(const flags of [0,0x55,0xff]){
   for(let i=0;i<6;i++){bus.write(0xf866+i,wanted.charCodeAt(i));bus.write(0xf871+i,actual.charCodeAt(i));}
   bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=0x70d8; SP=0xf000; HL=0xf871; B=6; C=0xd0; DE=0xf866; A=0x55; F=${flags}; IX=0x9abc; IY=0xdef0; IFF1=0; ackINT=false; T=-1;`);
   let n=0;while(!(cpu.eval('PC')===0x710d&&cpu.eval('T')<=0)&&n++<100000)cpu.busClockPulsesZ80(1);if(n>=100000)throw Error('Search timeout');
   results.push({wanted,actual,flags,before,after:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')},ix:cpu.eval('IX'),iy:cpu.eval('IY')});
  }return results;
 },{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const input={pc:0x70d8,sp:0xf000,hl:0xf871,de:0xf866,bc:0x06d0,a:0x55,f:row.flags};const result=continueBasicExpression(memory,input,{stopAt:[0x710d]});assert.deepEqual(result,row.regs,`${row.wanted}/${row.actual}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after));assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);const matched=row.wanted==='      '||row.wanted===row.actual;assert.equal(result.hl,matched?0x70ff:0x7106);}
 console.log(`ROM cassette name comparison $70d8–$710d: ${rows.length} connected cases matched registers and RAM; tape read and message output remain boundaries`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
