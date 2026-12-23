import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicTapeChannelIo } from '../../src/rom/basic-tape-channel-io.mjs';
import { stepBasicTapeBuffer } from '../../src/rom/basic-tape-buffer.mjs';
for(const n of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[n])throw Error(`Missing ${n}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try{
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const rows=await page.evaluate(({expected})=>{const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');for(const [a,b] of [[0x722a,0x722e],[0x728b,0x729a]])for(let i=a;i<=b;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');const rows=[];
 for(const count of [0,1,0x7f,0xfe,0xff])for(const value of [0,0x1a,0x41,0xff])for(const flags of [0,0xff]){const stack=0xf000,base=0xe100;for(let i=0;i<0x110;i++)bus.write(base+i,0xa5);bus.write(base+6,count);bus.write(stack,0x23);bus.write(stack+1,0xc1);const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));cpu.reset();cpu.eval(`PC=0x722a;SP=${stack};HL=${base};B=0x12;C=${value};DE=0x5678;A=0x33;F=${flags};IX=0x9abc;IY=0xdef0;IFF1=0;ackINT=false;T=-1;`);let n=0;while(!([0x722f,0xc123].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&n++<100000)cpu.busClockPulsesZ80(1);if(n>=100000)throw Error('Tape write timeout');rows.push({count,value,flags,before,after:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),regs:{pc:cpu.eval('PC'),sp:cpu.eval('SP'),hl:cpu.eval('HL'),de:cpu.eval('DE'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),a:cpu.eval('A'),f:cpu.eval('F')},ix:cpu.eval('IX'),iy:cpu.eval('IY')});}return rows;},{expected:Array.from(rom)});
 for(const row of rows){const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);let state={pc:0x722a,sp:0xf000,hl:0xe100,de:0x5678,bc:0x1200|row.value,a:0x33,f:row.flags};state=stepBasicTapeChannelIo(memory,state);state=stepBasicTapeBuffer(memory,state);state=stepBasicTapeChannelIo(memory,state);assert.deepEqual(state,row.regs,`count=${row.count} value=${row.value}`);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after));assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0]);assert.equal(state.pc,row.count===0xff?0x722f:0xc123);}
 console.log(`ROM cassette output $722a → $728b: ${rows.length} connected cases matched registers and RAM; flush and physical tape remain boundaries`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r))}
