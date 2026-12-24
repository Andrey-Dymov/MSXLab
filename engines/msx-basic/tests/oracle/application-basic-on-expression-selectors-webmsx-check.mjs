// Synthetic, silent PAL comparison: ON selectors with MOD and addition.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[key])throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.AUDIO_MONITOR_BUFFER_BASE=-2;WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});const page=await browser.newPage();
 await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(1500);
 const lines=[
 '5 ON ERROR GOTO 500',
 '10 FOR I=0 TO 6:A=0',
 '20 ON I MOD 5 GOTO 100,110,120,130,140',
 '30 POKE &HC100+I,A:NEXT I',
 '40 FOR J=-1 TO 3:A=0',
 '50 ON J+1 GOTO 200,210,220',
 '60 POKE &HC110+J+1,A:NEXT J',
 '70 POKE &HC1F0,1:END',
 '100 A=11:GOTO 30', '110 A=22:GOTO 30', '120 A=33:GOTO 30',
 '130 A=44:GOTO 30', '140 A=55:GOTO 30',
 '200 A=66:GOTO 60', '210 A=77:GOTO 60', '220 A=88:GOTO 60',
 '500 POKE &HC1F1,ERR:POKE &HC1F2,ERL/10:POKE &HC1F0,2:END'];
 const source=`NEW\r${lines.join('\r')}\rRUN\r`;
 await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');for(let i=0;i<7;i++)bus.write(0xc100+i,0);for(let i=0;i<5;i++)bus.write(0xc110+i,0);for(let i=0;i<3;i++)bus.write(0xc1f0+i,0);m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:[...rom]});
 let reference;for(let i=0;i<300;i++){reference=await page.evaluate(()=>{const m=WMSX.room.machine;for(let j=0;j<50;j++)m.videoClockPulse();const b=m.eval('bus');return [...Array.from({length:3},(_,k)=>b.read(0xc1f0+k)),...Array.from({length:7},(_,k)=>b.read(0xc100+k)),...Array.from({length:5},(_,k)=>b.read(0xc110+k))];});if(reference[0]===1)break;}
 assert.equal(reference[0],1,'reference program timed out');
 const app=createMachine({dialect:'msx'});app.initialize();app.loadText(lines.join('\n'));app.run({maxStatements:500});const actual=[...Array.from({length:3},(_,i)=>app.state.MEM[0xc1f0+i]),...Array.from({length:7},(_,i)=>app.state.MEM[0xc100+i]),...Array.from({length:5},(_,i)=>app.state.MEM[0xc110+i])];
 console.log(JSON.stringify({reference,actual}));assert.deepEqual(actual,reference);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
