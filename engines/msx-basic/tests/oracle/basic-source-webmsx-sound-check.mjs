import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name]) throw Error(`Missing ${name}`);
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const root=new URL('../../',import.meta.url);
const server=createServer(async(req,res)=>{try { if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');return res.end(engine);} if(/^\/(src|tests\/fixtures)\/[\w/.-]+\.mjs$/.test(req.url)&&!req.url.includes('..')) {res.setHeader('content-type','text/javascript');return res.end(await readFile(new URL('.'+req.url,root)));} res.end(html);}catch{res.statusCode=404;res.end();}});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 const result=await page.evaluate(async({rom})=>{
  const [{createWebMsxDevicePorts},{createSyntheticBasicEnvironment}]=await Promise.all([import('/src/core/webmsx-device-ports.mjs'),import('/tests/fixtures/synthetic-basic-environment.mjs')]);
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),pcBefore=cpu.eval('PC'),psg=machine.psg,ports=createWebMsxDevicePorts(machine);
  for(let i=0;i<16;i++){psg.outputA0(i);psg.outputA1(0);}psg.outputA0(15);psg.outputA1(15);psg.outputA0(0);
  const io=[];const fixture=createSyntheticBasicEnvironment(Uint8Array.from(rom),{psg:{write(port,value){io.push([port,value]);ports.write(port,value)}}});
  fixture.input('10 SOUND 0,42:SOUND 1,0:SOUND 7,62:SOUND 8,15');fixture.input('20 END');const {state,stubs}=fixture.run();
  const samples=psg.eval('Array.from({length:512},()=>audioChannel.nextSample())');
  return {pcBefore,pcAfter:cpu.eval('PC'),statePc:state.pc,io,registers:psg.eval('register.slice()'),sampleCount:new Set(samples.map(x=>JSON.stringify(x))).size,stubs};
 },{rom:Array.from(rom)});
 assert.equal(result.pcAfter,result.pcBefore,'WebMSX Z80 must remain paused');assert.equal(result.statePc,0x7304);assert.deepEqual(result.io,[[0xa0,0],[0xa1,42],[0xa0,1],[0xa1,0],[0xa0,7],[0xa1,190],[0xa0,8],[0xa1,15]]);assert.equal(result.registers[0],42);assert.equal(result.registers[1],0);assert.equal(result.registers[7],190);assert.equal(result.registers[8],15);assert.ok(result.sampleCount>1,'PSG should produce changing samples');
 console.log('JS BASIC source SOUND → transferred WRTPSG → existing WebMSX PSG: 4 writes and changing manual samples, Z80 paused; synthetic RAM/BIOS stubs; timing and audible output not tested');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
