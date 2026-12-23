import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { initializeBiosScreenCursor } from '../../src/core/bios-screen-cursor-home.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus');for(const [a,b] of [[0x0792,0x07a0],[0x0a69,0x0a6c],[0x0a7f,0x0a84]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`ROM mismatch ${p.toString(16)}`);const result=[];
 for(const sp of [0xf000,0xf3de,0xfbba])for(const a of [0,0x55,0xff])for(const f of [0,1,0x44,0xff]){for(let p=0xfbb2;p<0xfbca;p++)bus.write(p,(p*17+3)&255);bus.write(0xf3dc,0xa5);bus.write(0xf3dd,0x5a);const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=0x0792;SP=${sp};HL=0x1234;B=0x56;C=0x78;DE=0xe200;A=${a};F=${f};IFF1=0;INT=1;ackINT=false;T=-1`);let n=0;const end=sp===0xf3de?0x0101:0x0b26;while(!(cpu.eval('PC')===end&&cpu.eval('T')<=0)&&n++<100000)cpu.busClockPulsesZ80(1);if(n>=100000)throw Error(`timeout sp=${sp.toString(16)} a=${a} f=${f} end=${end.toString(16)} at ${cpu.eval('PC').toString(16)}`);result.push({sp,a,f,before,after:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')}});}return result;},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const actual=initializeBiosScreenCursor(memory,{pc:0x0792,sp:row.sp,hl:0x1234,de:0xe200,bc:0x5678,a:row.a,f:row.f,iff1:false});assert.deepEqual(actual,row.regs);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after));}
 console.log(`MSX1 BIOS cursor home and line table $0792–$07A0/$0A7F/$0A69: ${rows.length} cases matched WebMSX, registers and 16 KiB RAM including stack alias; stops before function-key display $0B26, IRQ not tested`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
