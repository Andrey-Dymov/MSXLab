import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(2000);
  const rows=await page.evaluate(({expected})=>{
    const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x7980;i<=0x7a2c;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
    const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
    const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
    const rows=[]; bus.write(0xf3e9,15); bus.write(0xf3ea,4); bus.write(0xf3eb,4);
    for(const {text,start,bios,ret} of [{text:'2',start:0x79cc,bios:0x005f,ret:0x79df},{text:'15,4,1',start:0x7980,bios:0x0062,ret:0x79ca},{text:'',start:0x00c3,bios:0x00c3,ret:0xc123}]){
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);bus.write(0xff66,0xc9);bus.write(0xff70,0xc9);bus.write(0xffc0,0xc9);
      for(let i=0;i<text.length;i++)bus.write(0xe200+i,text.charCodeAt(i));bus.write(0xe200+text.length,0);
      const before=snapshot();cpu.reset();cpu.eval(`PC=${start}; SP=0xf000; HL=0xe200; B=0x21; C=0x34; DE=0x2356; A=${text.charCodeAt(0)||0}; F=0; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===bios&&cpu.eval('T')<=0)&&cycles++<10000000)cpu.busClockPulsesZ80(1);
      if(cycles>=10000000)throw new Error(`${start.toString(16)} ${text} did not reach BIOS, PC=${cpu.eval('PC').toString(16)}`);
      const entry=regs(),entryRAM=snapshot();cycles=0;
      do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&cycles++<10000000);
      if(cycles>=10000000)throw new Error('BIOS did not return');
      const exit=regs(),exitRAM=snapshot();cycles=0;
      if(ret!==0xc123) do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<10000000);
      if(cycles>=10000000)throw new Error('BASIC did not return');
      rows.push({text,start,romRegs:Array.from(machine.vdp.eval('register.slice(0,8)')),ramColors:[bus.read(0xf3e9),bus.read(0xf3ea),bus.read(0xf3eb)],romVram:Array.from(machine.vdp.vram.slice(0,0x4000))});
    }return rows;
  },{expected:Array.from(rom)});
  for (const [i,row] of rows.entries()) {
    const machine=createMachine({dialect:'msx'});machine.initialize();machine.loadText(['10 SCREEN 2:END','10 SCREEN 2:COLOR 15,4,1:END','10 SCREEN 2:COLOR 15,4,1:CLS:END'][i]);machine.run();
    const video=machine.state.msxVideo, regs=Array.from(video.chip.state.registers.slice(0,8));
    const chunks=[[0,0x1800],[0x1800,0x1b00],[0x1b00,0x1b80],[0x2000,0x3800]];
    const ranges=chunks.map(([a,b])=>{let count=0,examples=[];for(let p=a;p<b;p++){const got=video.read(p),want=row.romVram[p];if(got!==want){count++;if(examples.length<5)examples.push([p,want,got]);}}return {from:a,to:b-1,count,examples};});
    assert.deepEqual(row.romRegs,[2,224,6,255,3,54,7,i===0?4:1],`ROM registers step ${i}`);
    assert.deepEqual(row.romVram.slice(0x1b00,0x1b10),[209,0,0,15,209,0,1,15,209,0,2,15,209,0,3,15]);
    assert.equal(row.romVram[0x2000],4);
    assert.deepEqual(regs,row.romRegs,`JS register step ${i}`);
    for (const range of ranges) assert.equal(range.count,0,`JS VRAM ${range.from.toString(16)}..${range.to.toString(16)} step ${i}: ${JSON.stringify(range.examples)}`);
    console.log(`SCREEN 2/COLOR/CLS stage ${i}: registers and initialized VRAM match ROM`);
  }

}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
