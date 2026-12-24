// Full BASIC/VDP interrupt check in a separate headless WebMSX instance.
// It uses only environment-supplied assets and never touches a running session.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { pathToFileURL } from 'node:url';

for (const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) {
  if (!process.env[name]) throw Error(`Missing ${name}`);
}
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH);
const html='<div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script>';
const server=createServer((req,res)=>{if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');res.end(engine);}else res.end(html);});
await new Promise(r=>server.listen(0,'127.0.0.1',r));
let browser;
try {
  const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));
  browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
  for(const off of [true,false]) {
    const page=await browser.newPage();
    try {
      await page.goto(`http://127.0.0.1:${server.address().port}/`);
      await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});
      // The MSX1E configuration first asks for the date. Wait for the prompt,
      // acknowledge it, then wait for the real BASIC interpreter to initialise.
      await page.waitForFunction(()=>{
        const v=WMSX.room.machine.vdp;
        return String.fromCharCode(...v.eval('vram.slice(layoutTableAddress,layoutTableAddress+960)')).includes('Enter date');
      },{timeout:30000});
      await page.evaluate(()=>WMSX.room.machine.eval('bios').getKeyboardExtension().typeString('\r'));
      await page.waitForTimeout(3000);
      const source='10 POKE &HC000,0:SCREEN 2:ON SPRITE GOSUB 100:SPRITE ON\r'+
        '20 VPOKE &H3800,255\r'+
        '30 PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),3,0\r'+
        '40 GOTO 40\r'+
        `100 POKE &HC000,PEEK(&HC000)+1:${off?'SPRITE OFF:':''}RETURN\rRUN\r`;
      await page.evaluate(({source,expected})=>{
        const machine=WMSX.room.machine,bus=machine.eval('bus');
        for(let i=0x4173;i<=0x41b3;i++) if(bus.read(i)!==expected[i]) throw Error('Different mapped ROM');
        machine.eval('bios').getKeyboardExtension().typeString(source);
      },{source,expected:Array.from(rom)});
      await page.waitForFunction(()=>WMSX.room.machine.eval('bus').read(0xc000)>0,{timeout:30000});
      await page.waitForTimeout(500);
      const result=await page.evaluate(()=>{
        const machine=WMSX.room.machine,bus=machine.eval('bus');
        return {count:bus.read(0xc000),screen:bus.read(0xfcaf),attrs:Array.from(machine.vdp.eval('vram.slice(0x1b00,0x1b08)'))};
      });
      assert.equal(result.screen,2);
      assert.deepEqual(result.attrs,[10,10,0,3,10,10,0,3]);
      if(off) assert.equal(result.count,1,'SPRITE OFF stops repeat events');
      else assert.ok(result.count>1,`persistent collision should recur, got ${result.count}`);
      console.log(`WebMSX ON SPRITE ${off?'OFF after first event':'continuing collision'}: ${result.count} handler calls`);
    } finally { await page.close(); }
  }
} finally {
  if(browser) await browser.close();
  await new Promise(r=>server.close(r));
}
