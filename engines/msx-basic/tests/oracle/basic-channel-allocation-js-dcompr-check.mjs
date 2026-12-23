import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { executeDcompr } from '../../src/core/bios-dcompr.mjs';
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
    for(let i=0x7e6b;i<=0x7ed7;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
    const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
    const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
    const rows=[];
    for(const text of ['0','1','2','3','7','14','15']){
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);bus.write(0xff66,0xc9);bus.write(0xff70,0xc9);
      bus.write(0xfc4a,0x80);bus.write(0xfc4b,0xf3);bus.write(0xf674,0);bus.write(0xf675,0xe0);bus.write(0xf672,0);bus.write(0xf673,0xe1);bus.write(0xf6c2,0);bus.write(0xf6c3,0xc1);
      const before=snapshot();cpu.reset();cpu.eval(`PC=0x7e6b; SP=0xf000; HL=0xe200; B=0x21; C=0x34; DE=0x2356; A=${Number(text)}; F=0; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;const events=[];
      while(cycles++<10000000){
        if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0xc123)break;
          if((pc===0x0020 && (bus.read(cpu.eval('SP'))|(bus.read((cpu.eval('SP')+1)&65535)<<8))===0x7e94)){
            const entry=regs(),entryRAM=snapshot(),sp=entry.sp,ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);let serviceCycles=0;
            do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===ret&&cpu.eval('T')<=0)&&serviceCycles++<3000000);
            if(serviceCycles>=3000000)throw new Error('BIOS service did not return');
            events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;
          }
        }cpu.busClockPulsesZ80(1);
      }
      if(cycles>=10000000)throw new Error('Allocation did not return');
      rows.push({text,before,events,final:regs(),finalRAM:snapshot()});
    }return rows;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const initial={pc:0x7e6b,sp:0xf000,hl:0xe200,bc:0x2134,de:0x2356,a:Number(row.text),f:0};
    let state=initial;
    for(const event of row.events){
      state=continueBasicExpression(memory,state,{stopAt:[event.entry.pc]});
      assert.deepEqual(state,event.entry,`${row.text}: BIOS input registers`);
      assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(event.entryRAM),`${row.text}: BIOS input RAM`);
      state=executeDcompr(memory,state);
      assert.deepEqual(state,event.exit,`${row.text}: JS DCOMPR output registers`);
      assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(event.exitRAM),`${row.text}: JS DCOMPR output RAM`);
    }
    assert.ok(row.events.some(event=>event.entry.pc===0x0020),`${row.text}: DCOMPR missing`);
    const final=continueBasicExpression(memory,state,{stopAt:[0xc123]});
    assert.deepEqual(final,row.final,`${row.text}: final registers`);
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.finalRAM),`${row.text}: final RAM`);
  }
  console.log(`ROM file allocation: ${rows.length} complete paths match using translated DCOMPR without replaying intermediate state; file devices are not compared`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
