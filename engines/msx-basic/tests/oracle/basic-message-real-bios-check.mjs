import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { beginBasicMessageOutput } from '../../src/rom/basic-message-output.mjs';
import { stepBasicStringOutput } from '../../src/rom/basic-string-output.mjs';
import { resetBasicOutputPosition } from '../../src/rom/reset-basic-output-position.mjs';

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
    for(let address=0x6678;address<=0x668d;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
    const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
    const cases=[[65,66,0],[65,13,66,0],[0]];const rows=[];
    for(const text of cases){
      const stack=0xf000;bus.write(stack,0x23);bus.write(stack+1,0xc1);bus.write(0xff48,0xc9);bus.write(0xff9d,0xc9);
      bus.write(0xf678,0x7a);bus.write(0xf679,0xf6);bus.write(0xf69b,0);bus.write(0xf69c,0xe0);bus.write(0xf416,0);bus.write(0xf864,0);bus.write(0xf865,0);
      for(let i=0;i<text.length;i++)bus.write(0xe100+i,text[i]);
      const before=snapshot();cpu.reset();cpu.eval(`PC=0x6678; SP=${stack}; HL=0xe100; B=0x21; C=0x34; DE=0x2356; A=0x55; F=0; IFF1=0; ackINT=false; T=-1;`);
      const events=[];let cycles=0;
      while(cycles++<3000000){
        if(cpu.eval('T')<=0){const pc=cpu.eval('PC');if(pc===0xc123||pc===0x406f)break;
          if(pc===0x0018||pc===0x014a){
            const entry=regs(),entryRAM=snapshot(),sp=entry.sp,ret=bus.read(sp)|(bus.read((sp+1)&65535)<<8);let serviceCycles=0;
            do {cpu.busClockPulsesZ80(1);} while(!(cpu.eval('PC')===ret && cpu.eval('T')<=0) && ++serviceCycles<2000000);
            if(serviceCycles>=2000000)throw new Error('BIOS service timed out');
            events.push({entry,entryRAM,exit:regs(),exitRAM:snapshot()});continue;
          }
        }cpu.busClockPulsesZ80(1);
      }
      if(cycles>=3000000)throw new Error('Message output timed out');
      rows.push({text,before,events,final:regs(),finalRAM:snapshot()});
    }return rows;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    let state=beginBasicMessageOutput(memory,{pc:0x6678,a:0x55,f:0,bc:0x2134,hl:0xe100,de:0x2356,sp:0xf000});
    for(const event of row.events){
      if(state.pc===0x7331)state=resetBasicOutputPosition(memory,state);
      assert.deepEqual(state,event.entry,'BIOS entry register mismatch');
      assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(event.entryRAM),'BIOS entry RAM mismatch');
      memory.buffer(0xc000,0x4000).set(event.exitRAM);state={...event.exit};
      if(state.pc===0x6686||state.pc===0x668b)state=stepBasicStringOutput(memory,state);
      else if(state.pc===0x7334){state=resetBasicOutputPosition(memory,state);state=stepBasicStringOutput(memory,state);}
      else throw new Error(`Unexpected BIOS return $${state.pc.toString(16)}`);
    }
    assert.deepEqual(state,row.final,'final register mismatch');
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.finalRAM),'final RAM mismatch');
  }
  console.log(`ROM $6678: ${rows.length} message paths matched with real WebMSX OUTDO/ISFLIO BIOS services`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
