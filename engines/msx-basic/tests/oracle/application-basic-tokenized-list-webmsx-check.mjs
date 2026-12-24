// Synthetic files only, isolated in-memory disk and silent MSX1 PAL.
// Includes quoted colons, DATA/REM and single/double BCD operands.
import assert from 'node:assert/strict';
import {createHash} from 'node:crypto';
import {readFile} from 'node:fs/promises';
import {createServer} from 'node:http';
import {pathToFileURL} from 'node:url';
import {cases,staleLinks} from '../fixtures/tokenized-basic/synthetic.mjs';
for(const key of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[key]) throw Error(`Missing ${key}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="DISKA";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true,args:['--mute-audio']});
 for(const c of [...cases.filter(c=>c.lines),...staleLinks]) {
  const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(5000);
  const setup=await page.evaluate(({bytes,expected})=>{const m=WMSX.room.machine,bios=m.eval('bios');for(let i=0x4000;i<0x8000;i++)if(bios.read(i)!==expected[i])return {error:'ROM mismatch',address:i};const socket=m.getDiskDriveSocket();if(!socket.hasDiskInterface())return {error:'Disk BASIC unavailable'};const ok=socket.getDrive().loadAsDiskFromFiles(0,'Synthetic',[{name:'TEST.BAS',content:Uint8Array.from(bytes)}],false);bios.getKeyboardExtension().typeString('\r\r');return {ok:!!ok};},{bytes:[...c.bytes],expected:[...rom]});assert.equal(setup.ok,true,JSON.stringify(setup));await page.waitForTimeout(2500);
  await page.evaluate(()=>WMSX.room.machine.eval('bios').getKeyboardExtension().typeString('LOAD"TEST.BAS"\rLIST\r'));
  let observed;
  for(let i=0;i<240;i++) {observed=await page.evaluate(()=>{const m=WMSX.room.machine;for(let n=0;n<40;n++)m.videoClockPulse();const v=m.eval('vdp'),regs=v.eval('register'),ram=v.eval('vram'),base=(regs[2]&15)*1024;return Array.from({length:24},(_,row)=>String.fromCharCode(...ram.slice(base+row*40,base+row*40+40)).trimEnd()).join('\n');});if(c.lines?.every(line=>observed.includes(`${line.number} ${line.text}`)))break;}
  console.log(JSON.stringify({name:c.name,expected:c.lines??null,screen:observed}));
  if(c.lines) assert.ok(c.lines.every(line=>observed.includes(`${line.number} ${line.text}`)),`${c.name}: LIST was not observed`);
  await page.close();
 }
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
