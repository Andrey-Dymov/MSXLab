import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus');for(let i=0x4514;i<=0x4523;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');const rows=[];
 for(const hl of [0,1,2,0x3fff,0x4000,0x4001,0x7fff,0x8000,0x8001,0xbfff,0xc000,0xc001,0xfffe,0xffff])for(const f of [0,255]){bus.write(0xf000,0x23);bus.write(0xf001,0xc1);const before=Array.from({length:65536},(_,i)=>bus.read(i));cpu.reset();cpu.eval(`PC=0x4514; SP=0xf000; HL=${hl}; B=0x12; C=0x34; DE=0x5678; A=0x55; F=${f}; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error(`timeout ${hl.toString(16)}`);const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));rows.push({hl,f,before,after,regs:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')}})}return rows},{expected:Array.from(rom)});
 for(const r of rows){const memory=new Memory();memory.buffer(0,65536).set(r.before);const actual=continueBasicExpression(memory,{pc:0x4514,a:0x55,f:r.f,bc:0x1234,de:0x5678,hl:r.hl,sp:0xf000},{stopAt:[0xc123]});assert.deepEqual(actual,r.regs,`HL ${r.hl.toString(16)}, F ${r.f}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(r.after),'RAM mismatch')}
 console.log(`ROM $4514 address boundaries: ${rows.length} cases matched, mapped 64 KiB inputs and 16 KiB RAM; alternative slots and interrupts excluded`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
