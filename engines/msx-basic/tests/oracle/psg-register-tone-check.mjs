import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
import { executeBiosPsgWrite } from '../../src/core/bios-psg-write.mjs';
import { Memory } from '../../src/core/memory.mjs';
for(const name of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const actions=[['write',0,3],['write',2,4],['write',4,7],['tick',40],['write',1,0xf1],['write',3,0xe2],['write',5,0xd3],['tick',25],['write',0,1],['write',1,0],['tick',15],['write',0,0],['write',2,0],['write',3,0],['tick',10],['write',4,0xff],['write',5,0xff],['tick',40],['write',0,2],['tick',20]];
 const rows=await page.evaluate(actions=>{const machine=WMSX.room.machine;machine.userPause(true,false);const p=machine.psg,audio=p.getAudioChannel();for(let i=0;i<16;i++){p.outputA0(i);p.outputA1(0);}p.outputA0(15);p.outputA1(15);p.outputA0(0);let initial=audio.saveState();initial.pa=initial.pb=initial.pc=initial.pac=initial.pbc=initial.pcc=initial.ca=initial.cb=initial.cc=0;audio.loadState(initial);const state=()=>{const t=audio.saveState();return [{period:t.pa,counter:t.pac,level:t.ca},{period:t.pb,counter:t.pbc,level:t.cb},{period:t.pc,counter:t.pcc,level:t.cc}];};const rows=[];
  for(const [op,a,b] of actions){if(op==='write'){p.outputA0(a);p.outputA1(b);rows.push({op,a,b,state:state()});}else for(let n=0;n<a;n++){audio.nextSample();rows.push({op,state:state()});}}
  return rows;
 },actions);
 const psg=new PsgRegisters(),memory=new Memory();let lastState;for(const row of rows){if(row.op==='write'){memory.write(0xf000,0x23);memory.write(0xf001,0xc1);executeBiosPsgWrite(memory,{pc:0x0093,sp:0xf000,hl:0,bc:0,de:row.b,a:row.a,f:0},psg);}else lastState=psg.nextToneSample();assert.deepEqual(psg.toneStates,row.state,`tone state ${row.op}`);if(row.op==='tick')assert.deepEqual(lastState,row.state.map(v=>v.level));}
 console.log(`PSG BIOS register writes → three tone clocks: ${rows.length} transitions matched WebMSX; no sound mixer, noise, envelopes or browser audio`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
