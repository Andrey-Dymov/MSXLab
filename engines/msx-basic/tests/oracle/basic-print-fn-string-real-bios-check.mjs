import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { runBasicPrintExecution } from '../../src/rom/basic-print-execution.mjs';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');

const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req, res) => {
  if (req.url === '/wmsx.js') { res.setHeader('content-type', 'text/javascript'); res.end(engine); }
  else { res.setHeader('content-type', 'text/html'); res.end(html); }
});
await new Promise(resolve => server.listen(0, '127.0.0.1', resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({ executablePath: process.env.MSX_BASIC_CHROME_PATH, headless: true });
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(() => !!window.WMSX?.room?.machine?.powerIsOn, { timeout: 30000 });
  await page.waitForTimeout(2000);
  const rows = await page.evaluate(({ expected }) => {
    const machine=WMSX.room.machine;machine.userPause(true,false);
    const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let address=0x4a24;address<=0x4a93;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
    const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
    const cases=[[],[0x41],[0x41,0x42]].map(chars=>[0x91,0xde,0x41,0x24,0x28,0x22,...chars,0x22,0x29,0]);const rows=[];
    for(const input of cases){
      const stack=0xf000,hl=0xe100;for(const hook of [0xff48,0xff43,0xff66,0xff6b,0xff52,0xff9d,0xfee9,0xff5c,0xff70,0xffa2])bus.write(hook,0xc9);
      bus.write(0xf87c,1);bus.write(0xf6c6,0);bus.write(0xf6c7,0xe5);bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf414,5);bus.write(0xf416,0);bus.write(0xf661,0);bus.write(0xf3b0,40);bus.write(0xf864,0);bus.write(0xf865,0);bus.write(hl,0);for(let i=0;i<input.length;i++)bus.write(hl+1+i,input[i]);
      bus.write(0xf672,0);bus.write(0xf673,0xe8);bus.write(0xf674,0);bus.write(0xf675,0xe5);bus.write(0xf69b,0);bus.write(0xf69c,0xe8);bus.write(0xf41c,0x64);bus.write(0xf41d,0);bus.write(0xf662,1);bus.write(0xf6a5,0);bus.write(0xf7b7,0);bus.write(0xf6c2,0);bus.write(0xf6c3,0xe4);bus.write(0xf6c4,0);bus.write(0xf6c5,0xe4);bus.write(0xf6c6,0x10);bus.write(0xf6c7,0xe4);for(let i=0;i<26;i++)bus.write(0xf6ca+i,2);bus.write(0xe300,0);const def=[0x97,0xde,0x41,0x24,0x28,0x58,0x24,0x29,0xef,0x58,0x24,0];for(let i=0;i<def.length;i++)bus.write(0xe301+i,def[i]);
      cpu.reset();cpu.eval('PC=0x6d4b; SP=0xf000; HL=0xe300; B=0x12; C=0x34; DE=0xe200; A=0x55; F=0x40; IFF1=0; ackINT=false; T=-1;');let initCycles=0;while(!(cpu.eval('PC')===0x485b&&cpu.eval('T')<=0)&&initCycles++<500000)cpu.busClockPulsesZ80(1);if(initCycles>=500000)throw new Error('DEF FN setup timeout');
      const before=snapshot();cpu.reset();cpu.eval(`PC=0x6d4b; SP=${stack}; HL=0xe100; B=0x12; C=0x34; DE=0xe200; A=0x55; F=0x40; IFF1=0; ackINT=false; T=-1;`);
      const events=[];let cycles=0;
      while(cycles++<3000000){
        if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if([0x4055,0x4061,0x4067,0x406d,0x406f,0x475a,0x6275].includes(pc))throw new Error('BASIC error '+pc.toString(16)+' DE '+cpu.eval('DE').toString(16)+' HL '+cpu.eval('HL').toString(16));if(pc===0x4601 && events.some(e=>e.entry.pc===0x0018 && e.entry.a===10))break;
          if(pc===0x0018||pc===0x014a){
            const entry=regs(),entryRAM=snapshot(),sp=entry.sp,ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);let serviceCycles=0;
            do {cpu.busClockPulsesZ80(1);} while(!(cpu.eval('PC')===ret && cpu.eval('T')<=0) && ++serviceCycles<2000000);
            if(serviceCycles>=2000000)throw new Error('BIOS service timed out');
            events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;
          }
        }cpu.busClockPulsesZ80(1);
      }
      if(cycles>=3000000)throw new Error('Message output timed out PC '+cpu.eval('PC').toString(16)+' HL '+cpu.eval('HL').toString(16)+' SP '+cpu.eval('SP').toString(16)+' BC '+((cpu.eval('B')<<8)|cpu.eval('C')).toString(16)+' DE '+cpu.eval('DE').toString(16)+' TYPE '+bus.read(0xf663)+' DAC '+[0,1,2,3,4,5,6,7].map(i=>bus.read(0xf7f6+i).toString(16)).join(','));
      rows.push({input,before,events,final:regs(),finalRAM:snapshot()});
    }return rows;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    memory.buffer(0,0x8000).set(rom);
    let state=runBasicPrintExecution(memory,{pc:0x6d4b,a:0x55,f:0x40,bc:0x1234,hl:0xe100,de:0xe200,sp:0xf000});
    const bytes=[];
    for(const event of row.events){
      if(state.pc===0xfee9){state.pc=memory.read(state.sp)|(memory.read((state.sp+1)&65535)<<8);state.sp=(state.sp+2)&65535;state=runBasicPrintExecution(memory,state);}
      assert.deepEqual(state,event.entry,'BIOS entry register mismatch');
      assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(event.entryRAM),'BIOS entry RAM mismatch');
      if(state.pc===0x18)bytes.push(state.a);
      memory.buffer(0xc000,0x4000).set(event.exitRAM);state=runBasicPrintExecution(memory,event.exit);
    }
    assert.equal(String.fromCharCode(...bytes),`${String.fromCharCode(...row.input.slice(6,-3))}\r\n`);
    assert.deepEqual(state,row.final,'final register mismatch');
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.finalRAM),'final RAM mismatch');
  }
  console.log(`ROM PRINT FNA$(string) to statement return: ${rows.length} paths matched with real WebMSX OUTDO/ISFLIO BIOS services`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
