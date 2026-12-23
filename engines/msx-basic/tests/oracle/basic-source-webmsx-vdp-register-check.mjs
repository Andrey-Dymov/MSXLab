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
  const [{createWebMsxVdpRegisterBiosHandler},{createSyntheticBasicEnvironment}]=await Promise.all([import('/src/core/webmsx-vdp-register-bios.mjs'),import('/tests/fixtures/synthetic-basic-environment.mjs')]);
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),pcBefore=cpu.eval('PC'),handler=createWebMsxVdpRegisterBiosHandler(machine),entries=[];
  const fixture=createSyntheticBasicEnvironment(Uint8Array.from(rom),{initializeDefaultTypes:true,stubScreen:true,onVdpRegisterBios(pc,state,memory){entries.push(pc);return handler(pc,state,memory);}});
  fixture.input('10 VDP(7)=241:PRINT VDP(7)');fixture.input('20 END');const {state,output}=fixture.run();
  return {pcBefore,pcAfter:cpu.eval('PC'),statePc:state.pc,entries,output:Array.from(output),value:machine.vdp.eval('register[7]'),shadow:fixture.memory.read(0xf3e6)};
 },{rom:Array.from(rom)});
 assert.equal(result.pcAfter,result.pcBefore,'WebMSX Z80 must remain paused');assert.equal(result.statePc,0x7304);assert.deepEqual(result.entries,[0x0047]);assert.equal(result.value,241);assert.equal(result.shadow,241);assert.equal(String.fromCharCode(...result.output),' 241 \r\n');
 console.log('JS source VDP → translated WRTVDP → WebMSX VDP: register and shadow agree; synthetic RAM, BIOS output stubs, IRQ and timing not tested');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
