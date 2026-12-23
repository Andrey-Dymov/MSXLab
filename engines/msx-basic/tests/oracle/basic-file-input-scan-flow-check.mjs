import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { Memory } from '../../src/core/memory.mjs';
import { stepBasicFileInputScan } from '../../src/rom/basic-file-input-scan.mjs';
import { stepBasicFileInputFinish } from '../../src/rom/basic-file-input-finish.mjs';

for (const name of ['MSX_BASIC_ROM_PATH', 'MSX_BASIC_WEBMSX_PATH', 'MSX_BASIC_PLAYWRIGHT_PATH', 'MSX_BASIC_CHROME_PATH']) if (!process.env[name]) throw new Error(`Missing ${name}`);
const rom = await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'), 'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine = await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html = '<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server = createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else{res.setHeader('content-type','text/html');res.end(html);}});
await new Promise(resolve=>server.listen(0,'127.0.0.1',resolve));
let browser;
try {
  const { chromium } = await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser = await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  const page = await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);
  await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const rows=await page.evaluate(({expected})=>{
    const machine=WMSX.room.machine;machine.userPause(true,false);
    const cpu=machine.eval('cpu'),bus=machine.eval('bus');
    for(let i=0x6dc6;i<=0x6e6a;i++)if(bus.read(i)!==expected[i])throw new Error(`Different mapped ROM at ${i.toString(16)}`);
    const rows=[];
    for(const entry of [0x6dcb,0x6ddc,0x6dfc]) for(const a of [0,10,13,32,34,44,65,255]) for(const de of [0x2c20,0x2222,0x002c]) for(const b of [1,2,255]) for(const hl of [0xe200,0xeffd,0xf000,0xf001]) {
      const sp=0xf000;
      for(let i=0;i<16;i++)bus.write(0xeff8+i,(0x30+i)&255);
      bus.write(0xe200,0x5e);
      const before=Uint8Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      cpu.reset();cpu.eval(`PC=${entry}; SP=${sp}; HL=${hl}; B=${b}; C=0x55; DE=${de}; IX=0x9abc; IY=0xdef0; A=${a}; F=0x01; IFF1=0; ackINT=false; T=-1;`);
      const stops=[0x6c71,0x6e0d,0x6e27,0x6e42];let cycles=0;
      while(!(stops.includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<100000)cpu.busClockPulsesZ80(1);
      if(cycles>=100000)throw new Error(`timeout ${entry.toString(16)} PC=${cpu.eval('PC').toString(16)}`);
      const after=Uint8Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
      rows.push({entry,a,de,b,hl,sp,before:btoa(String.fromCharCode(...before)),after:btoa(String.fromCharCode(...after)),actual:{pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')},ix:cpu.eval('IX'),iy:cpu.eval('IY')});
    }
    return rows;
  },{expected:Array.from(rom)});
  for(const row of rows){
    const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.buffer(0xc000,0x4000).set(Buffer.from(row.before,'base64'));
    let state={pc:row.entry,a:row.a,f:1,bc:(row.b<<8)|0x55,de:row.de,hl:row.hl,sp:row.sp};
    const stops=[0x6c71,0x6e0d,0x6e27,0x6e42];let steps=0;
    while(!stops.includes(state.pc)&&steps++<20)state=state.pc===0x6e61?stepBasicFileInputFinish(memory,state):stepBasicFileInputScan(memory,state);
    assert.ok(steps<20,`JS loop entry=${row.entry.toString(16)}`);
    const label=`entry=${row.entry.toString(16)} a=${row.a} de=${row.de.toString(16)} b=${row.b} hl=${row.hl.toString(16)}`;
    assert.deepEqual(state,row.actual,label);assert.deepEqual([row.ix,row.iy],[0x9abc,0xdef0],label);
    assert.deepEqual(memory.buffer(0xc000,0x4000),Uint8Array.from(Buffer.from(row.after,'base64')),label);
  }
  console.log(`ROM BASIC file-input scan and buffer write: ${rows.length} connected cases matched; real device read and finishing are boundaries`);
} finally {if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
