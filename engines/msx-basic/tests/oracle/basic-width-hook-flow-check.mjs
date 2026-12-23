import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';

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
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const rows=await page.evaluate(({expected})=>{
    const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x51c9;i<=0x5228;i++)if(bus.read(i)!==expected[i])throw new Error(`Different mapped ROM at ${i.toString(16)}`);
    const results=[];
    for(const mode of [0,1,2]) for(const value of [0,1,20,32,33,40,41,255]) for(const flags of [0,0xff]) {
      bus.write(0xff84,0x32);bus.write(0xff85,0xf0);bus.write(0xff86,0xe2);bus.write(0xff87,0xc9);
      bus.write(0xfcb0,mode);bus.write(0xf3b0,20);bus.write(0xf3ae,30);bus.write(0xf3af,31);bus.write(0xf3b2,29);bus.write(0xe2f0,0xff);
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=0x51cc; SP=0xf000; HL=0xe100; B=0x21; C=0x34; DE=${0x2300|value}; IX=0x9abc; IY=0xdef0; A=${value}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;const emitted=[];
      while(cycles++<1000000) {
        if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0xc123||pc===0x475a)break;
          if(pc===0x0018){emitted.push(cpu.eval('A'));const sp=cpu.eval('SP'),ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);cpu.eval(`PC=${ret}; SP=${(sp+2)&65535}; T=-1;`);continue;}}
        cpu.busClockPulsesZ80(1);
      }
      if(cycles>=1000000)throw new Error('WIDTH timed out');
      const changes=[];for(let i=0;i<before.length;i++){const value=bus.read(0xc000+i);if(value!==before[i])changes.push([i,value]);}
      results.push({mode,value,flags,before,changes,emitted,regs:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')},ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return results;
  },{expected:Array.from(rom)});
  for(const row of rows)for(const [name,run] of [['expression',continueBasicExpression],['print',runBasicPrintExecution]]){
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const options={stopAt:[0x18,0x475a,0xc123],onWidthHook:(mem,state)=>mem.write(0xe2f0,state.a)};
    let state=run(memory,{pc:0x51cc,a:row.value,f:row.flags,bc:0x2134,de:0x2300|row.value,hl:0xe100,sp:0xf000},options);const emitted=[];
    for(let i=0;state.pc===0x18&&i<4;i++){emitted.push(state.a);state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;state=run(memory,state,options);}
    assert.notEqual(state.pc,0x18,`${name} exceeded OUTDO limit`);
    assert.deepEqual(emitted,row.emitted,`${name} output`);assert.deepEqual(state,row.regs,`${name}: mode ${row.mode} value ${row.value} flags ${row.flags}`);
    const expected=Uint8Array.from(row.before);for(const [i,value] of row.changes)expected[i]=value;
    assert.deepEqual(memory.buffer(0xc000,0x4000),expected,`${name} RAM`);assert.equal(row.ix,0x9abc);assert.equal(row.iy,0xdef0);
  }
  console.log(`ROM WIDTH with machine H_WIDT: ${rows.length} cases, both JS dispatchers; OUTDO stubbed, IRQ disabled`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
