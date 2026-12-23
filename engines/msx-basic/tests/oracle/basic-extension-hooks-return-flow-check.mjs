import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicExtensionHooks } from '../../src/rom/basic-extension-hooks.mjs';
for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(let i=0x7c16;i<=0x7c75;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');const rows=[];
 for(let idx=0;idx<19;idx++)for(const flags of [0,0xff]){const entry=0x7c16+5*idx,hook=0xfdef+5*idx;bus.write(hook,0xc9);bus.write(0xf000,0x23);bus.write(0xf001,0xc1);const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=${entry}; SP=0xf000; HL=0xe100; B=0x12; C=0x34; DE=0x5678; A=0xa5; F=${flags}; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!(cpu.eval('PC')===0x475a&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error(`timeout ${entry.toString(16)} pc=${cpu.eval('PC').toString(16)}`);const after=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));rows.push({entry,flags,before,after,pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')});}return rows;},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let s={pc:row.entry,sp:0xf000,hl:0xe100,de:0x5678,bc:0x1234,a:0xa5,f:row.flags};s=stepBasicExtensionHooks(memory,s);assert.equal(memory.read(s.pc),0xc9);s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&0xffff)<<8);s.sp=(s.sp+2)&0xffff;s=stepBasicExtensionHooks(memory,s);if(s.pc===0x7c73)s=stepBasicExtensionHooks(memory,s);const expected={pc:row.pc,sp:row.sp,hl:row.hl,de:row.de,bc:row.bc,a:row.a,f:row.f};assert.deepEqual(s,expected,`entry ${row.entry.toString(16)}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`RAM ${row.entry.toString(16)}`);}
 console.log(`ROM $7C16–$7C75: ${rows.length} connected extension hook returns matched registers and RAM; hooks RET only, error handler excluded`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
