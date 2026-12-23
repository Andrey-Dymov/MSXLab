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
// Named JP vectors from the documented MSX1 BIOS source. Each pair is input,target.
const vectors={CALATR:[0x0087,0x06f9],CALPAT:[0x0084,0x06e4],CALSLT:[0x001c,0x0217],CHGET:[0x009f,0x10cb],CHPUT:[0x00a2,0x08bc],CHSNS:[0x009c,0x0d6a],ENASLT:[0x0024,0x025e],FETCHC:[0x0114,0x1639],FILVRM:[0x0056,0x0815],GICINI:[0x0090,0x04bd],GRPPRT:[0x008d,0x1510],GTPAD:[0x00db,0x12ac],GTPDL:[0x00de,0x1273],GTSTCK:[0x00d5,0x11ee],GTTRIG:[0x00d8,0x1253],INITIO:[0x003b,0x049d],INLIN:[0x00b1,0x23d5],LDIRMV:[0x0059,0x070f],LDIRVM:[0x005c,0x0744],LPTOUT:[0x00a5,0x085d],OUTDLP:[0x014d,0x1b63],PINLIN:[0x00ae,0x23bf],POSIT:[0x00c6,0x088e],QINLIN:[0x00b4,0x23cc],RDSLT:[0x000c,0x01b6],RDVRM:[0x004a,0x07d7],READC:[0x011d,0x1647],SETC:[0x0120,0x167e],WRTPSG:[0x0093,0x1102],WRTVRM:[0x004d,0x07cd]};
assert.equal(Object.keys(vectors).length,30);
const matrix=(await readFile(new URL('../../docs/research/bios-candidate-matrix.csv',import.meta.url),'utf8')).trim().split('\n').slice(1);
assert.equal(matrix.length,30);
for (const line of matrix) {const [name,address,target]=line.split(',',3);assert.ok(vectors[name],`Unknown matrix vector ${name}`);assert.deepEqual(vectors[name],[parseInt(address.slice(1),16),parseInt(target.slice(1),16)],`${name}: matrix`);}
for (const [name,[address,target]] of Object.entries(vectors)) assert.deepEqual([...rom.subarray(address,address+3)],[0xc3,target&255,target>>>8],`${name}: local ROM`);
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});await new Promise(r=>server.listen(0,'127.0.0.1',r));let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});const page=await browser.newPage();
  await page.goto(`http://127.0.0.1:${server.address().port}/`);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
  const actual=await page.evaluate(v=>{const m=WMSX.room.machine;m.userPause(true,false);const bus=m.eval('bus');return Object.fromEntries(Object.entries(v).map(([name,[address]])=>[name,[bus.read(address),bus.read(address+1),bus.read(address+2)]]));},vectors);
  for(const [name,[,target]] of Object.entries(vectors))assert.deepEqual(actual[name],[0xc3,target&255,target>>>8],`${name}: WebMSX`);
  console.log('30 named BIOS JP vectors matched PAL ROM and WebMSX MSX1E; routine execution and device behavior not tested');
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
