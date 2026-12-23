import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { runBasicProgram, BasicRuntimeBoundaryError } from '../../src/rom/basic-program-runtime.mjs';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const rows=await page.evaluate(({expected})=>{
    const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x7348;i<=0x7350;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
    const rows=[];
    for(const [entry,values] of [[0x7348,[0,1,255]],[0x734c,[0,1,255]]])for(const value of values)for(const flags of [0,1,0x80]){
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=0xf000; HL=0xe200; B=0x12; C=0x34; DE=0x2356; A=${value}; F=${flags}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!([0x009c,0x009f].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<10000)cpu.busClockPulsesZ80(1);
      if(cycles>=10000)throw new Error(`timeout ${entry}`);
      rows.push({entry,value,flags,before,after:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i)),bios:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')}});
    }return rows;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(row.before);
    const initial={pc:row.entry,a:row.value,f:row.flags,bc:0x1234,de:0x2356,hl:0xe200,sp:0xf000};
    const sentinel=new Error('stop at BIOS');let observed;
    assert.throws(()=>runBasicProgram(memory,initial,{onBios:(pc,state)=>{observed={pc,state};throw sentinel;}}), error=>error===sentinel);
    assert.equal(observed.pc,row.bios.pc);assert.deepEqual(observed.state,row.bios);assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.after));
    const withoutCallback=new Memory();withoutCallback.buffer(0,0x8000).set(rom);withoutCallback.buffer(0xc000,0x4000).set(row.before);
    assert.throws(()=>runBasicProgram(withoutCallback,initial),error=>error instanceof BasicRuntimeBoundaryError&&error.pc===row.bios.pc);
  }
  console.log(`INKEY$ CHSNS/CHGET runtime BIOS boundaries: ${rows.length} cases matched WebMSX; keyboard BIOS behavior not tested`);
}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
