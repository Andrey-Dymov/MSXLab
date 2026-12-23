import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicPlayParameters } from '../../src/rom/basic-play-parameters.mjs';
import { getBiosPlayVoicePointer } from '../../src/core/bios-play-voice-pointer.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
const rows=await page.evaluate(({expected})=>{const m=WMSX.room.machine;m.userPause(true,false);const cpu=m.eval('cpu'),bus=m.eval('bus');for(let i=0x7586;i<=0x75fb;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');const rows=[];
for(const entry of [0x7586,0x759e,0x75be,0x75c8,0x75e2,0x75ef])for(const value of [0,1,8,15,16,32,64,65,0x100,0xffff])for(const voice of [0,1,2])for(const flags of [0,1]){
  const sp=0xf000;bus.write(sp,0x23);bus.write(sp+1,0xc1);bus.write(0xfb38,voice);for(let i=0;i<111;i++)bus.write(0xfb41+i,(i*17+value)&255);
  const snap=()=>{let s='';for(let i=0;i<0x4000;i++)s+=String.fromCharCode(bus.read(0xc000+i));return btoa(s)};const before=snap();
  cpu.reset();cpu.eval(`PC=${entry};SP=${sp};HL=0xe200;B=0x12;C=0x34;DE=${value};A=0xa5;F=${flags};IFF1=0;ackINT=false;T=-1;`);
  let cycles=0;while(!([0xc123,0x75df].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);if(cycles>=100000)throw Error(`timeout ${entry.toString(16)} ${value} ${voice} ${flags} PC=${cpu.eval('PC').toString(16)}`);
  rows.push({entry,value,voice,flags,before,after:snap(),result:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')}});
}return rows},{expected:Array.from(rom)});
for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(Buffer.from(row.before,'base64'));let s={pc:row.entry,sp:0xf000,hl:0xe200,de:row.value,bc:0x1234,a:0xa5,f:row.flags};let steps=0;while(![0xc123,0x75df].includes(s.pc)&&steps++<100){if(s.pc===0x0153)s=getBiosPlayVoicePointer(memory,s);else if(s.pc===0x0020)s=executeDcompr(memory,s);else s=stepBasicPlayParameters(memory,s)}assert.ok(steps<100);assert.deepEqual(s,row.result,`registers ${row.entry.toString(16)}/${row.value}/${row.voice}/${row.flags}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(Buffer.from(row.after,'base64')),`RAM ${row.entry.toString(16)}/${row.value}/${row.voice}/${row.flags}`)}
console.log(`PLAY parameters via translated GETVC2/DCOMPR: ${rows.length} cases matched, registers and RAM; errors and sound device excluded`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
