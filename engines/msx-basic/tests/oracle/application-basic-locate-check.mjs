import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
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
    for(let i=0x7766;i<=0x77a4;i++)if(bus.read(i)!==expected[i])throw new Error('Different mapped ROM');
    const snapshot=()=>Array.from({length:0x4000},(_,i)=>bus.read(0xc000+i));
    const regs=()=>({pc:cpu.eval('PC'),a:cpu.eval('A'),f:cpu.eval('F'),bc:(cpu.eval('B')<<8)|cpu.eval('C'),de:cpu.eval('DE'),hl:cpu.eval('HL'),sp:cpu.eval('SP')});
    const rows=[];
    for(const {text,width,goal} of [{"text": "0,0", "width": 32, "goal": [0, 0]}, {"text": "31,23", "width": 32, "goal": [31, 23]}, {"text": "32,24", "width": 32, "goal": [31, 23]}, {"text": "255,255", "width": 32, "goal": [31, 23]}, {"text": "1.1,1.1", "width": 32, "goal": [1, 1]}, {"text": "1.5,1.5", "width": 32, "goal": [1, 1]}, {"text": "1.9,1.9", "width": 32, "goal": [1, 1]}, {"text": "2.5,2.5", "width": 32, "goal": [2, 2]}, {"text": "39,23", "width": 40, "goal": [39, 23]}, {"text": "40,24", "width": 40, "goal": [39, 23]}, {"text": "255,255", "width": 40, "goal": [39, 23]}]){
      bus.write(0xf3b0,width);
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);bus.write(0xff66,0xc9);bus.write(0xff70,0xc9);
      for(let i=0;i<text.length;i++)bus.write(0xe200+i,text.charCodeAt(i));bus.write(0xe200+text.length,0);
      const before=snapshot();cpu.reset();cpu.eval(`PC=0x7766; SP=0xf000; HL=0xe200; B=0x21; C=0x34; DE=0x2356; A=${text.charCodeAt(0)}; F=0; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!(cpu.eval('PC')===0x00c6&&cpu.eval('T')<=0)&&cycles++<3000000)cpu.busClockPulsesZ80(1);
      if(cycles>=3000000)throw new Error(`LOCATE ${text} did not reach POSIT, PC=${cpu.eval('PC').toString(16)}`);
      const entry=regs(),entryRAM=snapshot();cycles=0;
      do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===0x77a3&&cpu.eval('T')<=0)&&cycles++<3000000);
      if(cycles>=3000000)throw new Error('POSIT did not return');
      const exit=regs(),exitRAM=snapshot();cycles=0;
      do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<3000000);
      if(cycles>=3000000)throw new Error('LOCATE did not return');
      rows.push({text,width,goal,after:[exitRAM[0x33dd]-1,exitRAM[0x33dc]-1]});
    }return rows;
  },{expected:Array.from(rom)});
  for(const row of rows) {
    assert.deepEqual(row.after,row.goal,`ROM: ${row.text}, width ${row.width}`);
    let actual;
    const output=runApplicationBasic(`10 SCREEN ${row.width===40?0:1}:LOCATE ${row.text}:END`,{locate(x,y){actual=[x,y];}});
    assert.doesNotMatch(output,/ERROR/,`JS: ${row.text}`);
    assert.deepEqual(actual,row.after,`JS vs ROM: ${row.text}, width ${row.width}`);
  }
  console.log(`LOCATE: ${rows.length} ROM BIOS and application BASIC cursor coordinates matched`);

}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
