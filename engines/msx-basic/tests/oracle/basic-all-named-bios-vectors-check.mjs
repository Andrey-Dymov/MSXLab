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
const matrix=(await readFile(new URL('../../docs/research/bios-direct-calls.csv',import.meta.url),'utf8')).trim().split('\n').slice(1);
const vectors=Object.fromEntries(matrix.map(line=>{const [name,address,target]=line.split(',',3);return [name,[parseInt(address.slice(1),16),parseInt(target.slice(1),16)]];}));
assert.equal(matrix.length,79);assert.equal(Object.keys(vectors).length,79);
for (const [name,[address,target]] of Object.entries(vectors)) assert.deepEqual([...rom.subarray(address,address+3)],[0xc3,target&255,target>>>8],`${name}: local ROM`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const actual=await page.evaluate(v=>{const m=WMSX.room.machine;m.userPause(true,false);const bus=m.eval('bus');return Object.fromEntries(Object.entries(v).map(([name,[address]])=>[name,[bus.read(address),bus.read(address+1),bus.read(address+2)]]));},vectors);
  const different=[];
  for(const [name,[address,target]] of Object.entries(vectors)) {
    const expected=[0xc3,target&255,target>>>8];
    if (JSON.stringify(actual[name])!==JSON.stringify(expected)) {
      different.push({name,address:address.toString(16),expected,actual:actual[name]});
      assert.ok(address>=0xe1 && address<=0xf5, `${name}: unexpected difference outside known BIOS range`);
    }
  }
  console.log(JSON.stringify({total:Object.keys(vectors).length, matching:Object.keys(vectors).length-different.length, different},null,2));
  console.log('Vector bytes only; routine execution and hardware behavior not tested');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
