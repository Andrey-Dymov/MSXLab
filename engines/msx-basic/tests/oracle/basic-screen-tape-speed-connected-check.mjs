import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(let i=0x79cc;i<=0x7a47;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');const rows=[];
 for(const text of [',,,1',',,,2',',,,0',',,,3'])for(const flags of [0,0x55]){bus.write(0xf000,0x23);bus.write(0xf001,0xc1);for(const hook of [0xff48,0xff66,0xff6b,0xff70,0xff75,0xff7a,0xffc0])bus.write(hook,0xc9);for(let i=0;i<10;i++)bus.write(0xf3fc+i,(0x30+i*7)&255);for(let i=0;i<text.length;i++)bus.write(0xe200+i,text.charCodeAt(i));bus.write(0xe200+text.length,0);const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));const before=snapshot();cpu.reset();cpu.eval(`PC=0x79cc; SP=0xf000; HL=0xe200; B=0x21; C=0x34; DE=0x2356; A=${text.charCodeAt(0)}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!([0xc123,0x475a].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&n++<1000000)cpu.busClockPulsesZ80(1);if(n>=1000000)throw Error(`timeout ${text} pc=${cpu.eval('PC').toString(16)}`);rows.push({text,flags,before,after:snapshot(),regs:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')}});}
 return rows;},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const actual=continueBasicExpression(memory,{pc:0x79cc,sp:0xf000,hl:0xe200,bc:0x2134,de:0x2356,a:row.text.charCodeAt(0),f:row.flags},{stopAt:[0xc123,0x475a]});assert.deepEqual(actual,row.regs,`${row.text}: registers`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after),`${row.text}: RAM`);}
 console.log(`ROM SCREEN cassette speed: ${rows.length} connected cases matched registers and RAM; device and error handler remain boundaries`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
