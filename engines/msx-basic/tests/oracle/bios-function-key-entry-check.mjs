import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBiosFunctionKeyEntry } from '../../src/core/bios-function-key-entry.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus');for(const [a,b] of [[0x0b26,0x0b33],[0x0b9c,0x0ba4]])for(let p=a;p<=b;p++)if(bus.read(p)!==expected[p])throw Error(`ROM mismatch ${p.toString(16)}`);const result=[];
 for(const pc of [0x0b26,0x0b2b,0x0b2e])for(const value of [0,1,2,0x7f,0x80,0xff])for(const mode of [0,1,2,3,0x80,0xff])for(const f of [0,0xff]){bus.write(0xf3de,value);bus.write(0xfcaf,mode);bus.write(0xf000,0xcf);bus.write(0xf001,0xee);const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=${pc};SP=0xf000;HL=0x1234;B=0x56;C=0x78;DE=0xe200;A=0x55;F=${f};IFF1=0;INT=1;ackINT=false;T=-1`);let n=0;const end=pc===0x0b26?(value?0x0b2b:0xeecf):pc===0x0b2b?0xfdb3:(mode<2?0x0b34:0xeecf);while(!(cpu.eval('PC')===end&&cpu.eval('T')<=0)&&n++<1000)cpu.busClockPulsesZ80(1);if(n>=1000)throw Error(`timeout ${pc.toString(16)} ${mode}`);result.push({pc,value,mode,f,before,after:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F'),iff1:!!cpu.eval('IFF1')}});}return result;},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);const actual=stepBiosFunctionKeyEntry(memory,{pc:row.pc,sp:0xf000,hl:0x1234,de:0xe200,bc:0x5678,a:0x55,f:row.f,iff1:false});assert.deepEqual(actual,row.regs,JSON.stringify({pc:row.pc,value:row.value,mode:row.mode,f:row.f}));assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after));}
 console.log(`MSX1 BIOS FNKSB $0B26–$0B33/$0B9C–$0BA4: ${rows.length} cases matched WebMSX; H.DSPF, function-key display and IRQ remain external`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
