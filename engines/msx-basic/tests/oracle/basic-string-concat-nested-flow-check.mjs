import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { continueBasicExpression } from '../../src/rom/basic-expression-flow.mjs';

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
  const rows = await page.evaluate(({ expected }) => {
    const machine = WMSX.room.machine;
    machine.userPause(true, false);
    const cpu = machine.eval('cpu'), bus = machine.eval('bus');
    for(let address=0x6787;address<=0x67c6;address++)if(bus.read(address)!==expected[address])throw new Error('Different mapped ROM');
    const results=[];
    for(const left of [0,1,7,253]) for(const right of [0,1,2]) {
      const entry=0x6794, stack=0xf000, leftPtr=0xe800-left, rightPtr=leftPtr-right, heap=rightPtr-1;
      const word=(address,value)=>{bus.write(address,value&255);bus.write(address+1,value>>>8);};
      word(stack,0xe100);word(stack+2,0xc123);
      bus.write(0xf67a,left);word(0xf67b,leftPtr);bus.write(0xf67d,right);word(0xf67e,rightPtr);
      word(0xf678,0xf680);word(0xf7f8,0xf67d);word(0xf674,0xe300);word(0xf69b,heap);bus.write(0xff9d,0xc9);
      for(let i=0;i<left;i++)bus.write(leftPtr+i,(i*17+3)&255);
      for(let i=0;i<right;i++)bus.write(rightPtr+i,(i*29+5)&255);
      // A permanent right-hand string follows the result of the first concat.
      bus.write(0xe180,2);word(0xe181,0xe190);bus.write(0xe190,88);bus.write(0xe191,89);
      const before=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${stack}; HL=0xf67a; B=0x12; C=0x34; DE=0xe300; IX=0x9abc; IY=0xdef0; A=0; F=0; IFF1=0; ackINT=false; T=-1;`);
      const run=()=>{let cycles=0;while(!([0x406f,0x66b6,0x4c73].includes(cpu.eval('PC')) && cpu.eval('T')<=0) && cycles++<100000)cpu.busClockPulsesZ80(1);if(cycles>=100000)throw new Error('Routine timeout');};
      const snapshot=()=>({a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),hl:cpu.eval('HL'),de:cpu.eval('DE'),sp:cpu.eval('SP'),pc:cpu.eval('PC'),ram:Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i))});
      run();const first=snapshot();
      if(first.pc!==0x4c73)throw new Error('First concat failed');
      const descriptor=bus.read(0xf7f8)|(bus.read(0xf7f9)<<8);
      word(0xf7f8,0xe180);word(stack,0xe100);word(stack+2,0xc123);
      cpu.eval(`PC=${entry}; SP=${stack}; HL=${descriptor}; A=0; F=0; T=-1;`);
      const secondInput={pc:entry,sp:stack,hl:descriptor,a:0,f:0,bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE')};
      const beforeSecond=Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));run();const second=snapshot();
      results.push({left,right,before,first,descriptor,beforeSecond,secondInput,second});
    }
    return results;
  }, {expected:Array.from(rom)});
  for (const row of rows) {
    const memory=new Memory();memory.buffer(0xc000,0x4000).set(row.before);
    const input={pc:0x6794,a:0,f:0,bc:0x1234,hl:0xf67a,de:0xe300,sp:0xf000};
    const first=continueBasicExpression(memory,input,{stopAt:[0x406f,0x66b6,0x4c73]});
    const {ram:firstRam,...firstRegisters}=row.first;
    assert.deepEqual(first,firstRegisters,`first registers ${row.left}+${row.right}`);
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(firstRam),`first RAM ${row.left}+${row.right}`);
    assert.equal(memory.read(0xf7f8)|(memory.read(0xf7f9)<<8),row.descriptor);
    assert.equal(row.descriptor,0xf67a,'both source temporary descriptors were released');
    assert.equal(memory.read(0xf678)|(memory.read(0xf679)<<8),0xf67d,'one result descriptor remains');
    const dataAddress=memory.read(0xf67b)|(memory.read(0xf67c)<<8);
    const expectedBytes=[...Array.from({length:row.left},(_,i)=>(i*17+3)&255),...Array.from({length:row.right},(_,i)=>(i*29+5)&255)];
    assert.equal(memory.read(0xf67a),expectedBytes.length);
    assert.deepEqual([...memory.buffer(dataAddress,expectedBytes.length)],expectedBytes,'first concatenation contents');
    memory.write(0xf7f8,0x80);memory.write(0xf7f9,0xe1);
    memory.write(0xf000,0);memory.write(0xf001,0xe1);memory.write(0xf002,0x23);memory.write(0xf003,0xc1);
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(row.beforeSecond),'nested input RAM');
    const second=continueBasicExpression(memory,row.secondInput,{stopAt:[0x406f,0x66b6,0x4c73]});
    const {ram:secondRam,...secondRegisters}=row.second;
    assert.deepEqual(second,secondRegisters,`nested registers ${row.left}+${row.right}`);
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(secondRam),`nested RAM ${row.left}+${row.right}`);
    assert.equal(second.pc,row.left+row.right+2>255?0x406f:0x4c73,'nested overflow');
    if(second.pc===0x4c73){
      const address=memory.read(0xf67b)|(memory.read(0xf67c)<<8);
      assert.equal(memory.read(0xf67a),expectedBytes.length+2);
      assert.deepEqual([...memory.buffer(address,expectedBytes.length+2)],[...expectedBytes,88,89],'nested result contents');
      assert.equal(memory.read(0xf678)|(memory.read(0xf679)<<8),0xf67d,'only final temporary descriptor remains');
    }
  }
  console.log(`ROM nested temporary string concatenation: ${rows.length} pairs matched, registers and 16 KiB RAM; begins after operand evaluation and injects second operand`);
} finally { if(browser) await browser.close(); await new Promise(resolve=>server.close(resolve)); }
