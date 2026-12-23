import assert from 'node:assert/strict';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';
for(const n of ['MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[n]) throw Error(`Missing ${n}`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const files=new Map();
for(const name of ['webmsx-device-ports','bios-vram','bios-psg-write','bios-psg-read','bios-keyboard-matrix-scan','memory'])files.set(`/src/core/${name}.mjs`,await readFile(new URL(`../../src/core/${name}.mjs`,import.meta.url)));
const html='<!doctype html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else if(files.has(req.url)){res.setHeader('content-type','text/javascript');res.end(files.get(req.url));}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
 const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
 await page.locator('#wmsx').click(); const keysBefore=await page.evaluate(()=>Array.from({length:11},(_,i)=>WMSX.room.machine.getControllersSocket().readKeyboardPort(i))); await page.keyboard.down('a');
 const result=await page.evaluate(async()=>{
  const [{createWebMsxDevicePorts},{executeBiosVram},{executeBiosPsgWrite},{executeBiosPsgRead},{scanBiosKeyboardMatrix},{Memory}]=await Promise.all(['/src/core/webmsx-device-ports.mjs','/src/core/bios-vram.mjs','/src/core/bios-psg-write.mjs','/src/core/bios-psg-read.mjs','/src/core/bios-keyboard-matrix-scan.mjs','/src/core/memory.mjs'].map(x=>import(x)));
  const machine=WMSX.room.machine;machine.userPause(true,false);const cpu=machine.eval('cpu'),pcBefore=cpu.eval('PC'),ports=createWebMsxDevicePorts(machine,{bus:machine.eval('bus')}),memory=new Memory();memory.write(0xf000,0x34);memory.write(0xf001,0x12);
  const base={a:0x5a,f:0,bc:0,de:0,hl:0x1234,sp:0xf000};
  executeBiosVram(memory,{...base,pc:0x004d},ports);const direct=machine.vdp.eval('vram[0x1234]');const read=executeBiosVram(memory,{...base,pc:0x004a},ports).a;
  executeBiosPsgWrite(memory,{...base,pc:0x0093,a:8,de:0x0b},ports);const psgRegister=machine.psg.eval('register[8]');const psgRead=executeBiosPsgRead(memory,{...base,pc:0x0096,a:8},ports).a;
  const expectedKeys=Array.from({length:11},(_,i)=>machine.getControllersSocket().readKeyboardPort(i));scanBiosKeyboardMatrix(memory,{...base,pc:0x0d12},ports);const keys=Array.from(memory.buffer(0xfbe5,11));return {direct,read,psgRegister,psgRead,expectedKeys,keys,pcBefore,pcAfter:cpu.eval('PC')};
 });
 await page.keyboard.up('a');assert.ok(result.keys.some((v,i)=>v!==keysBefore[i]), 'keyboard event did not reach PPI matrix');const keysAfter=await page.evaluate(()=>Array.from({length:11},(_,i)=>WMSX.room.machine.getControllersSocket().readKeyboardPort(i)));assert.deepEqual(keysAfter,keysBefore,'keyboard release did not restore matrix');
 assert.deepEqual(result,{direct:0x5a,read:0x5a,psgRegister:0x0b,psgRead:0x0b,expectedKeys:result.expectedKeys,keys:result.expectedKeys,pcBefore:result.pcBefore,pcAfter:result.pcBefore});console.log('WebMSX device adapter: JS BIOS VRAM write/read PSG write/read and keyboard PPI scan with a pressed key operate on existing paused WebMSX machine without Z80 execution; timing/rendering/audio not tested');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
