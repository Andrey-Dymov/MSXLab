import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
import { PsgRegisters } from '../../src/core/psg-registers.mjs';
import { executeBiosPsgWrite } from '../../src/core/bios-psg-write.mjs';
import { Memory } from '../../src/core/memory.mjs';
for(const name of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH'])if(!process.env[name])throw Error(`Missing ${name}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.PSG_PAN="8";WMSX.PSG_VOL="f";WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine)}else res.end(html)});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const actions=[['write',0,3],['write',2,4],['write',4,7],['write',6,3],['write',7,0xb0],['write',8,16],['write',9,16],['write',10,16]];
 for(let shape=0;shape<16;shape++)for(const period of [0,1,2,7]){actions.push(['write',11,period],['write',12,0],['write',13,shape],['tick',40],['write',13,shape],['tick',20]);}
 actions.push(['write',11,2],['write',12,1],['write',13,0x0a],['tick',40],['write',8,15],['write',9,0],['write',10,16],['write',7,0x80],['tick',40]);
 const rows=await page.evaluate(actions=>{const machine=WMSX.room.machine;machine.userPause(true,false);const p=machine.psg,audio=p.getAudioChannel();for(let i=0;i<16;i++){p.outputA0(i);p.outputA1(0);}p.outputA0(15);p.outputA1(15);p.outputA0(0);let initial=audio.saveState();initial.pa=initial.pb=initial.pc=initial.pac=initial.pbc=initial.pcc=initial.ca=initial.cb=initial.cc=0;initial.pn=1;initial.pnc=1;initial.cn=0;initial.lf=0x1fffe;initial.pe=1;initial.pec=1;initial.ce=0;initial.de=0;initial.cne=initial.ate=initial.ale=initial.he=false;audio.loadState(initial);const state=()=>{const t=audio.saveState();return {tones:[{period:t.pa,counter:t.pac,level:t.ca},{period:t.pb,counter:t.pbc,level:t.cb},{period:t.pc,counter:t.pcc,level:t.cc}],noise:{period:t.pn,counter:t.pnc,level:t.cn,lfsr:t.lf},envelope:{period:t.pe,counter:t.pec,level:t.ce,direction:t.de,continue:t.cne,attack:t.ate,alternate:t.ale,hold:t.he}};};const rows=[];
  for(const [op,a,b] of actions){if(op==='write'){p.outputA0(a);p.outputA1(b);rows.push({op,a,b,state:state()});}else for(let n=0;n<a;n++){const sample=audio.nextSample();rows.push({op,state:state(),sample});}}
  return rows;
 },actions);
 const psg=new PsgRegisters(),memory=new Memory();for(const row of rows){if(row.op==='write'){memory.write(0xf000,0x23);memory.write(0xf001,0xc1);executeBiosPsgWrite(memory,{pc:0x0093,sp:0xf000,hl:0,bc:0,de:row.b,a:row.a,f:0},psg);}else assert.ok(Math.abs(psg.nextSample()-row.sample)<1e-14,'mono mixer sample');assert.deepEqual(psg.toneStates,row.state.tones,`tone state ${row.op}`);assert.deepEqual(psg.noiseState,row.state.noise,`noise state ${row.op}`);assert.deepEqual(psg.envelopeState,row.state.envelope,`envelope state ${row.op}`);}
 console.log(`PSG BIOS register writes → tone/noise/envelope mixer: ${rows.length} transitions matched WebMSX mono samples and phase; no stereo, browser audio or physical timing`);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
