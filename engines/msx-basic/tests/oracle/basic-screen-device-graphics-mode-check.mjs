import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicScreenDevice } from '../../src/rom/basic-screen-device.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const result=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(let p=0x7196;p<=0x71a1;p++)if(bus.read(p)!==expected[p])throw Error('Different mapped ROM');const rows=[];bus.write(0xf000,0x23);bus.write(0xf001,0xc1);let baseline;
 for(let mode=0;mode<256;mode++)for(const c of [0,0x20,0x7f,0xff]){bus.write(0xfcaf,mode);baseline=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=0x7196; SP=0xf000; HL=0xe200; B=0x12; C=${c}; DE=0x5678; A=0xa5; F=0x55; IX=0x9abc; IY=0xdef0; IFF1=0; ackINT=false; T=-1;`);let n=0;while(!([0x475a,0x008d].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&n++<10000)cpu.busClockPulsesZ80(1);if(n>=10000)throw Error('Timeout');for(let i=0;i<baseline.length;i++)if(bus.read(0xc000+i)!==baseline[i])throw Error(`RAM changed ${i}`);rows.push({mode,c,a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),ix:cpu.eval('IX'),iy:cpu.eval('IY')});}
 return {rows,baseline};},{expected:Array.from(rom)});
 for(const row of result.rows){const m=new Memory();m.buffer(0xc000,0x4000).set(result.baseline);m.write(0xfcaf,row.mode);const actual=stepBasicScreenDevice(m,{pc:0x7196,a:0xa5,f:0x55,bc:0x1200|row.c,de:0x5678,hl:0xe200,sp:0xf000});const {mode,c,ix,iy,...expected}=row;assert.deepEqual(actual,expected,`mode ${mode} c ${c}`);assert.deepEqual([ix,iy],[0x9abc,0xdef0]);const ram=Uint8Array.from(result.baseline);ram[0xfcaf-0xc000]=mode;assert.deepEqual(m.buffer(0xc000,0x4000),ram);}
 console.log(`ROM GRP $7196: ${result.rows.length} mode/character cases matched registers and RAM; stops before error or GRPPRT BIOS`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
