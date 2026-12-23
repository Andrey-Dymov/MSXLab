import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const root=new URL('../../',import.meta.url);
const server=createServer(async(req,res)=>{try { if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');return res.end(engine);} if(/^\/src\/[\w/.-]+\.mjs$/.test(req.url)&&!req.url.includes('..')) {res.setHeader('content-type','text/javascript');return res.end(await readFile(new URL('.'+req.url,root)));} res.end(html);}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const count=await page.evaluate(async({rom})=>{
  const [{createWebMsxVdpRegisterBiosHandler},{Memory}]=await Promise.all([import('/src/core/webmsx-vdp-register-bios.mjs'),import('/src/core/memory.mjs')]);
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
  for(const [a,b] of [[0x0047,0x0049],[0x057f,0x0593]]) for(let i=a;i<=b;i++)if(bus.read(i)!==rom[i])throw Error(`Different ROM at ${i}`);
  const handler=createWebMsxVdpRegisterBiosHandler(machine);let count=0;
  const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
  const resetVdp=()=>{machine.vdp.eval('register.fill(0);status.fill(0);vramPointer=0;dataFirstWrite=null;dataPreRead=0;');machine.vdp.input99();};
  for(const reg of [0,1,2,7]) for(const value of [0,1,0x5a,0xff]) {
   resetVdp();for(let i=0;i<8;i++)bus.write(0xf3df+i,0xa0+i);bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
   const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
   cpu.reset();cpu.eval(`PC=0x0047; SP=0xf000; HL=0x2468; DE=0x1234; B=${value}; C=${reg}; A=0x55; F=0x01; IFF1=0; ackINT=false; T=-1;`);
   let cycles=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);if(cycles>=100000)throw Error('BIOS did not return');
   const expected=regs(), shadow=Array.from({length:8},(_,i)=>bus.read(0xf3df+i)), vdp=machine.vdp.eval('register.slice(0,8)');
   resetVdp();const memory=new Memory();memory.buffer(0xc000,0x4000).set(before);
   let actual=handler(0x0047,{pc:0x0047,a:0x55,f:1,bc:(value<<8)|reg,de:0x1234,hl:0x2468,sp:0xf000},memory);
   delete actual.iff1;delete actual.iff2;
   if(JSON.stringify(actual)!==JSON.stringify(expected)) {for(const k of Object.keys(expected))if(actual[k]!==expected[k])throw Error(`register ${k}: ${actual[k]} != ${expected[k]}, reg ${reg}, value ${value}`);}
   for(let i=0;i<8;i++){if(memory.read(0xf3df+i)!==shadow[i])throw Error('shadow mismatch');if(machine.vdp.eval(`register[${i}]`)!==vdp[i])throw Error('VDP mismatch');}count++;
  }
  return count;
 },{rom:Array.from(rom)});
 assert.equal(count,16);console.log(`BIOS WRTVDP → WebMSX VDP: ${count} cases compared with native ROM; register shadow and VDP registers, interrupts not delivered`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
