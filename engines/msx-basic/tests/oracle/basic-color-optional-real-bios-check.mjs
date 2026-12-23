import assert from 'node:assert/strict';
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
    const rows=[];
    for(const {text,start,bios,ret} of [{text:',,7',start:0x7980,bios:0x0062,ret:0x79ca},{text:'0,0,0',start:0x7980,bios:0x0062,ret:0x79ca},{text:'15,15,15',start:0x7980,bios:0x0062,ret:0x79ca},{text:'1,,2',start:0x7980,bios:0x0062,ret:0x79ca},{text:'5',start:0x7980,bios:0x0062,ret:0x79ca},{text:',3',start:0x7980,bios:0x0062,ret:0x79ca}]){
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);bus.write(0xff66,0xc9);bus.write(0xff70,0xc9);bus.write(0xffc0,0xc9);
      for(let i=0;i<text.length;i++)bus.write(0xe200+i,text.charCodeAt(i));bus.write(0xe200+text.length,0);
      const before=snapshot();cpu.reset();cpu.eval(`PC=${start}; SP=0xf000; HL=0xe200; B=0x21; C=0x34; DE=0x2356; A=${text.charCodeAt(0)}; F=0; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===bios&&cpu.eval('T')<=0)&&cycles++<10000000)cpu.busClockPulsesZ80(1);
      if(cycles>=10000000)throw new Error(`${start.toString(16)} ${text} did not reach BIOS, PC=${cpu.eval('PC').toString(16)}`);
      const entry=regs(),entryRAM=snapshot();cycles=0;
      do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&cycles++<10000000);
      if(cycles>=10000000)throw new Error('BIOS did not return');
      const exit=regs(),exitRAM=snapshot();cycles=0;
      do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<10000000);
      if(cycles>=10000000)throw new Error('BASIC did not return');
      rows.push({text,start,bios,before,entry,entryRAM,exit,exitRAM,final:regs(),finalRAM:snapshot()});
    }return rows;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const initial={pc:row.start,sp:0xf000,hl:0xe200,bc:0x2134,de:0x2356,a:row.text.charCodeAt(0),f:0};
    const entry=continueBasicExpression(memory,initial,{stopAt:[row.bios]});
    assert.deepEqual(entry,row.entry,`${row.text}: BIOS input registers`);
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.entryRAM),`${row.text}: BIOS input RAM`);
    memory.buffer(0xc000,0x4000).set(row.exitRAM);
    const final=continueBasicExpression(memory,row.exit,{stopAt:[0xc123]});
    assert.deepEqual(final,row.final,`${row.text}: final registers`);
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.finalRAM),`${row.text}: final RAM`);
  }
  console.log(`ROM COLOR optional arguments: ${rows.length} paths match around actual WebMSX BIOS; VDP is not compared`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
