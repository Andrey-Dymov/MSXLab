// Silent MSX1 PAL differential for SWAP variables.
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
 '10 SCREEN 2:COLOR 15,4,4:PSET (255,191),6:PSET (0,191),7',
 '20 PSET (255,0),9:PSET (0,0),6:PRESET (0,0)',
 '30 POKE &HC100,POINT(255,191):POKE &HC101,POINT(0,191)',
 '40 POKE &HC102,POINT(255,0):POKE &HC103,POINT(0,0)',
 '50 POKE &HC104,VPEEK(&H17FF):POKE &HC105,VPEEK(&H37FF)',
 '60 POKE &HC106,VPEEK(&H1707):POKE &HC107,VPEEK(&H3707)',
 '70 POKE &HC108,VPEEK(&HF8):POKE &HC109,VPEEK(&H20F8)',
 '80 POKE &HC1F0,1:END'];
 const source=`NEW\r${lines.join('\r')}\rRUN\r`;
 await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])throw Error('Different mapped ROM');for(let i=0;i<10;i++)bus.write(0xc100+i,99);bus.write(0xc1f0,0);m.eval('bios').getKeyboardExtension().typeString(source);},{source,expected:[...rom]});
 let reference;for(let i=0;i<300;i++){reference=await page.evaluate(()=>{const m=WMSX.room.machine;for(let j=0;j<50;j++)m.videoClockPulse();const b=m.eval('bus');return [b.read(0xc1f0),...Array.from({length:10},(_,k)=>b.read(0xc100+k))];});if(reference[0]===1)break;}
 assert.equal(reference[0],1,'reference program timed out');
 const app=createMachine({dialect:'msx'});app.initialize();app.loadText(lines.join('\n'));app.run({maxStatements:1000});const actual=[app.state.MEM[0xc1f0],...Array.from({length:10},(_,i)=>app.state.MEM[0xc100+i])];
 console.log(JSON.stringify({reference,actual}));assert.deepEqual(actual,reference);
}finally{if(browser)await browser.close();await new Promise(r=>server.close(r));}
