import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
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
    bus.write(0xf000,0x23);bus.write(0xf001,0xc1);cpu.reset();cpu.eval('PC=0x005f; SP=0xf000; A=0; F=0; IFF1=0; ackINT=false; T=-1;');let setupCycles=0;while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&setupCycles++<10000000)cpu.busClockPulsesZ80(1);if(setupCycles>=10000000)throw Error('SCREEN 0 setup timeout');const rows=[];
    for(const text of ["15,4,1", ",,7", "0,0,0", "15,15,15", "1,,2", "5", ",3", "1.9,2.9,3.9", "0,15.9", "16", "1,", ",", ",,", ",3,", "1,2,", "1,,2,", ""]){
      bus.write(0xf3e9,15);bus.write(0xf3ea,4);bus.write(0xf3eb,4);
      bus.write(0xf000,0x23);bus.write(0xf001,0xc1);bus.write(0xff66,0xc9);bus.write(0xff70,0xc9);bus.write(0xffc0,0xc9);
      for(let i=0;i<text.length;i++)bus.write(0xe200+i,text.charCodeAt(i));bus.write(0xe200+text.length,0);
      const beforeVram=Array.from(machine.vdp.vram.slice(0,0x4000));cpu.reset();cpu.eval(`PC=0x7980; SP=0xf000; HL=0xe200; B=0x21; C=0x34; DE=0x2356; A=${text.charCodeAt(0)||0}; F=${text?'0':'0x44'}; IFF1=0; ackINT=false; T=-1;`);
      let cycles=0;while(!([0x0062,0x406f].includes(cpu.eval('PC'))&&cpu.eval('T')<=0)&&cycles++<1000000)cpu.busClockPulsesZ80(1);
      if(cycles>=1000000)throw Error(`COLOR ${text} timeout at ${cpu.eval('PC').toString(16)}`);
      const pc=cpu.eval('PC'),error=cpu.eval('DE')&255;
      if(pc===0x0062) { do{cpu.busClockPulsesZ80(1);}while(!(cpu.eval('PC')===0xc123&&cpu.eval('T')<=0)&&cycles++<1000000);if(cycles>=1000000)throw Error(`COLOR ${text} BIOS timeout`); }
      const vram=Array.from(machine.vdp.vram.slice(0,0x4000));let changed=0;for(let i=0;i<vram.length;i++)if(vram[i]!==beforeVram[i])changed++;
      rows.push({mode:bus.read(0xfcaf),vdpMode:machine.vdp.eval('modeData.name'),text,error:pc===0x406f?error:null,colors:[bus.read(0xf3e9),bus.read(0xf3ea),bus.read(0xf3eb)],reg7:machine.vdp.eval('register[7]'),changed});
    }
    return rows;
  },{expected:Array.from(rom)});
  const expected={
    '15,4,1':{colors:[15,4,1]}, ',,7':{colors:[15,4,7]}, '0,0,0':{colors:[0,0,0]},
    '15,15,15':{colors:[15,15,15]}, '1,,2':{colors:[1,4,2]}, '5':{colors:[5,4,4]}, ',3':{colors:[15,3,4]},
    '1.9,2.9,3.9':{colors:[1,2,3]}, '0,15.9':{colors:[0,15,4]}, '1,':{colors:[1,4,4]}, ',':{colors:[15,4,4]},
    '16':{error:5,jsError:/\?FC ERROR/}, ',,':{error:24,jsError:/Missing operand/}, ',3,':{error:24,jsError:/Missing operand/},
    '1,2,':{error:24,jsError:/Missing operand/}, '':{error:24,jsError:/Missing operand/},
    '1,,2,':{colors:[1,4,2],jsError:/\?SN ERROR/}
  };
  for(const row of rows) {
    const item=expected[row.text],changes=[];const m=createMachine({dialect:'msx',setColors(...values){changes.push(values);}});m.initialize();m.clearOutput();m.loadText(`10 COLOR ${row.text}:END`);m.run();
    assert.equal(row.mode,0);assert.equal(row.vdpMode,'T1');assert.equal(row.changed,0,`text VRAM COLOR ${row.text}`);
    if(item.error) {assert.equal(row.error,item.error,`ROM error COLOR ${row.text}`);assert.match(m.getOutput(),item.jsError);}
    else {
      assert.equal(row.error,null,`ROM COLOR ${row.text}`);assert.deepEqual(row.colors,item.colors,`ROM colors ${row.text}`);
      assert.equal(row.reg7,(item.colors[0]<<4)|item.colors[1],`ROM R7 ${row.text}`);
      assert.deepEqual(m.state.colors,item.colors,`JS colors ${row.text}`);assert.deepEqual(changes.at(-1),item.colors);
      if(item.jsError)assert.match(m.getOutput(),item.jsError);else assert.doesNotMatch(m.getOutput(),/ERROR|Missing operand/);
    }
  }
  console.log(`COLOR text mode: ${rows.length} ROM cases verified; colors, R7, VRAM and JS outcomes`);

}finally{if(browser)await browser.close();await new Promise(resolve=>server.close(resolve));}
