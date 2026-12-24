import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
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
    for(let i=0x7943;i<=0x7959;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
    const rows=[],socket=machine.getControllersSocket(), keyboard=WMSX.room.keyboard;
    for (const [label,space,ports] of [['released',false,[255,255]],['space',true,[255,255]],['port1a',false,[239,255]],['port2a',false,[255,239]],['port1b',false,[223,255]],['port2b',false,[255,223]]]) for(let value=0;value<=4;value++){
      keyboard.processMSXKey('SPACE',space);socket.readControllerPort=port=>ports[port];
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);
      cpu.reset();cpu.eval(`PC=0x00d8; SP=0xf000; HL=0xe200; B=0x12; C=0x34; DE=0x2356; A=${value}; F=0; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
      if(cycles>=1000000)throw Error(`timeout ${label} ${value}`);rows.push({label,index:value,result:cpu.eval('A')});
    }
    return rows;
  },{expected:Array.from(rom)});
  const triggered={released:-1,space:0,port1a:1,port2a:2,port1b:3,port2b:4};
  for(const row of rows) {
    const active=row.index===triggered[row.label];
    assert.equal(row.result,active?255:0,`ROM GTTRIG ${row.label} / ${row.index}`);
    const output=runApplicationBasic(`10 PRINT STRIG(${row.index}):END`,{readTrigger:index=>index===triggered[row.label]});
    assert.equal(output,active?'-1 \n':' 0 \n',`JS STRIG ${row.label} / ${row.index}`);
  }
  console.log(`STRIG: ${rows.length} ROM GTTRIG and application BASIC input states matched; no event timing`);

}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
