import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) {
  if (!process.env[name]) throw new Error(`Missing ${name}`);
}
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const expectedPatch=[0xed,0xe0,0xc9,0xed,0xe2,0xc9,0xed,0xe4,0xc9,0xed,0xe5,0xc9,0xed,0xe6,0xc9,0xed,0xe7,0xc9,0xed,0xe8,0xc9];
assert.equal(rom.subarray(0x00e1,0x00f6).length,21);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
assert.equal(createHash('sha256').update(engine).digest('hex'),'f24443faf9a55a018785eaf2cf291d74e19284e3785b291a2c0ef29af06b07bd','Unexpected WebMSX bundle');
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const result=await page.evaluate(bytes=>{
    const m=WMSX.room.machine;m.userPause(true,false);const bus=m.eval('bus');
    const actual=Array.from({length:21},(_,i)=>bus.read(0x00e1+i));
    const copy=Uint8Array.from(bytes), driver=new wmsx.ImageCassetteDriver();
    driver.patchTapeBIOS(copy,{getMachineTypeSocket:()=>({getMachineType:()=>0})});
    return {actual,patched:Array.from(copy.slice(0x00e1,0x00f6))};
  },[...rom]);
  assert.deepEqual(result.actual,expectedPatch,'WebMSX mapped cassette vectors');
  assert.deepEqual(result.patched,expectedPatch,'WebMSX cassette driver patch');
  assert.notDeepEqual([...rom.subarray(0x00e1,0x00f6)],expectedPatch,'reference ROM must remain unmodified');
  console.log('WebMSX MSX1E cassette driver produces all 21 observed patched BIOS bytes; cassette I/O and timing not tested');

} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
