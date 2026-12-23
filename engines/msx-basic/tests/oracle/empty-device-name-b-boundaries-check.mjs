import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { normalizeEmptyDeviceName } from '../../src/rom/empty-device-name.mjs';
for (const n of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[n]) throw Error(`Missing ${n}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});
await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(let i=0x7fb7;i<=0x7fbd;i++)if(bus.read(i)!==expected[i])throw Error('mapped ROM mismatch');
 bus.write(0xf000,0x23);bus.write(0xf001,0xc1);const before=new Uint8Array(0x4000);for(let i=0;i<before.length;i++)before[i]=bus.read(0xc000+i);
 const result=[];for(let b=0;b<256;b++)for(const a of [0,1,0x80,0xff])for(const f of [0,0xff]){cpu.reset();cpu.eval(`PC=0x7fb7;SP=0xf000;HL=0xe100;B=${b};C=0x34;DE=0x5678;IX=0x9abc;IY=0xdef0;A=${a};F=${f};IFF1=0;ackINT=false;T=-1;`);let n=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&n++<5000)cpu.busClockPulsesZ80(1);if(n>=5000)throw Error('timeout');for(let i=0;i<before.length;i++)if(bus.read(0xc000+i)!==before[i])throw Error(`RAM changed at ${i}`);result.push({a,b,f,outA:cpu.eval('A'),outB:cpu.eval('B'),outF:cpu.eval('F'),de:cpu.eval('DE'),c:cpu.eval('C'),hl:cpu.eval('HL'),ix:cpu.eval('IX'),iy:cpu.eval('IY'),sp:cpu.eval('SP')});}return result;
 },{expected:Array.from(rom)});
 for(const row of rows){assert.deepEqual(normalizeEmptyDeviceName(row.a,row.b),{a:row.outA,b:row.outB,de:row.de,f:row.outF},JSON.stringify(row));assert.deepEqual([row.c,row.hl,row.ix,row.iy,row.sp],[0x34,0xe100,0x9abc,0xdef0,0xf002]);}
 console.log(`ROM $7FB7: ${rows.length} cases, every B with A=0/1/80/FF and two input flags; registers and RAM matched`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
