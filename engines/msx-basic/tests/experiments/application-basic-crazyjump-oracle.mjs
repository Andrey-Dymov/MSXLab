// Real MSX1 PAL + browser application smoke test using the unchanged local BAS.
// This does not claim cycle-accurate sound or a complete game playthrough.
import assert from 'node:assert/strict';
import { createHash } from 'node:crypto';
import { readFile } from 'node:fs/promises';
import { createServer } from 'node:http';
import { resolve, extname } from 'node:path';
import { pathToFileURL } from 'node:url';
for(const name of ['MSX_BASIC_ROM_PATH','MSX_BASIC_WEBMSX_PATH','MSX_BASIC_PLAYWRIGHT_PATH','MSX_BASIC_CHROME_PATH']) if(!process.env[name])throw Error(`Missing ${name}`);
const sourcePath=process.env.MSX_BASIC_CRAZYJUMP_PATH ?? '.local/application-basic-examples/crazyjmp.bas';
const sourceBytes=await readFile(sourcePath), source=sourceBytes.toString('utf8');
const sourceSha=createHash('sha256').update(sourceBytes).digest('hex');
assert.equal(sourceSha,'831d1c1554c111c83cd7ca37a8018fecd80cf7f196c84b878515eb71df86353b','Unexpected CrazyJump sample');
const numbers=source.split(/\r?\n/).flatMap(line=>{const m=/^\s*(\d+)/.exec(line);return m?[Number(m[1])]:[]});
const engine=await readFile(process.env.MSX_BASIC_WEBMSX_PATH),rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79','Unexpected reference ROM');
const srcRoot=resolve('src'),appRoot=resolve(srcRoot,'experiments/application-basic');
const html='<html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script></html>';
const server=createServer(async(req,res)=>{try{
 if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');return res.end(engine);}
 if(req.url.startsWith('/src/')){const path=resolve(srcRoot,decodeURIComponent(req.url.slice(5).split('?')[0]));if(!path.startsWith(`${srcRoot}/`))throw Error('Invalid path');res.setHeader('content-type',{'.mjs':'text/javascript','.css':'text/css','.html':'text/html'}[extname(path)]??'application/octet-stream');return res.end(await readFile(path));}
 res.setHeader('content-type','text/html');res.end(html);
}catch{res.statusCode=404;res.end();}});
await new Promise(r=>server.listen(0,'127.0.0.1',r));const url=`http://127.0.0.1:${server.address().port}`;
const {chromium}=await import(pathToFileURL(process.env.MSX_BASIC_PLAYWRIGHT_PATH));let browser;
try {
 browser=await chromium.launch({executablePath:process.env.MSX_BASIC_CHROME_PATH,headless:true});
 const page=await browser.newPage({viewport:{width:1024,height:768}});await page.goto(url);await page.waitForFunction(()=>!!window.WMSX?.room?.machine?.powerIsOn,{timeout:30000});await page.waitForTimeout(5000);
 const info=await page.evaluate(({source,expected})=>{const m=WMSX.room.machine,bus=m.eval('bus');for(let i=0x4000;i<0x8000;i++)if(bus.read(i)!==expected[i])return {error:'BASIC ROM mismatch',address:i};m.eval('bios').getKeyboardExtension().typeString('NEW\r'+source+'\rRUN\r');return {ok:true};},{source,expected:[...rom]});assert.equal(info.ok,true,JSON.stringify(info));
 let state;
 for(let step=0;step<300;step++){
  await page.evaluate(()=>{let m=WMSX.room.machine;for(let i=0;i<50;i++)m.videoClockPulse()});
  state=await page.evaluate(()=>{const m=WMSX.room.machine,b=m.eval('bus'),v=m.eval('vdp');const word=a=>b.read(a)|(b.read(a+1)<<8);let p=word(0xf676),lines=[],seen=new Set();while(p>=0x8000&&p<0xf000&&!seen.has(p)&&lines.length<1000){seen.add(p);const n=word(p);if(!n)break;lines.push(word(p+2));p=n;}return {lines,line:word(0xf41c),mode:b.read(0xfcaf),r1:v.eval('register[1]')};});
  if(state.lines.length===numbers.length&&state.mode===2&&(state.r1&64)&&state.line<10000)break;
 }
 assert.deepEqual(state.lines,numbers,'Not all source lines loaded unmodified');assert.equal(state.mode,2,'Reference did not enter SCREEN 2');assert.ok(state.r1&64,'Reference display still disabled');assert.ok(state.line<10000,'Reference did not reach gameplay');
 await page.waitForTimeout(500);await page.screenshot({path:'/tmp/crazyjump-original.png'});
 const capture=()=>page.evaluate(()=>{const m=WMSX.room.machine,v=m.eval('vdp'),mem=v.eval('vram'),r=v.eval('register'),at=(r[5]&127)*128,x=128,y=60,n=mem[((r[2]&15)*1024)+(y>>3)*32+(x>>3)],o=(y>>6)*2048+n*8+(y&7),bits=mem[((r[4]&4)*2048)+o],colors=mem[((r[3]&128)*64)+o],index=(bits&(128>>(x&7)))?colors>>4:colors&15;return {sprite:[...mem.slice(at,at+16)],index,palette:[...v.eval('colorPaletteReal')]};});
 const before=await capture();await page.evaluate(()=>{const m=WMSX.room.machine;for(let i=0;i<66;i++)m.videoClockPulse()});const control=await capture();assert.deepEqual(control.sprite.slice(0,2),before.sprite.slice(0,2),'Character moved before input');
 await page.keyboard.down('Space');await page.evaluate(()=>{let m=WMSX.room.machine;for(let i=0;i<12;i++)m.videoClockPulse()});await page.keyboard.up('Space');await page.evaluate(()=>{let m=WMSX.room.machine;for(let i=0;i<12;i++)m.videoClockPulse()});await page.keyboard.down('Space');await page.evaluate(()=>{let m=WMSX.room.machine;for(let i=0;i<12;i++)m.videoClockPulse()});await page.keyboard.up('Space');await page.evaluate(()=>{let m=WMSX.room.machine;for(let i=0;i<30;i++)m.videoClockPulse()});const after=await capture();assert.notDeepEqual(after.sprite.slice(0,2),control.sprite.slice(0,2),'Reference character did not respond to Space');await page.screenshot({path:'/tmp/crazyjump-original-after-space.png'});
 const appText=await readFile(`${appRoot}/app.mjs`,'utf8'),match=/const palette\s*=\s*\[([^\]]+)\]/.exec(appText);assert.ok(match,'Application palette missing');const appPalette=match[1].match(/#[a-f\d]{6}/gi);const originalPalette=before.palette.slice(0,16).map(n=>`#${[n&255,(n>>>8)&255,(n>>>16)&255].map(v=>v.toString(16).padStart(2,'0')).join('')}`);assert.deepEqual(appPalette,originalPalette,'All 16 palette entries must match WebMSX');
 const app=await browser.newPage({viewport:{width:1024,height:768}});await app.goto(`${url}/src/experiments/application-basic/index.html`);await app.locator('#program').fill(source);await app.locator('#run').click();await app.waitForFunction(()=>{const c=document.querySelector('#graphics'),d=c.getContext('2d').getImageData(0,0,256,192).data;let count=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>0)count++;return !c.hidden&&count>15000},{timeout:20000});await app.waitForTimeout(3000);assert.equal(await app.locator('#run-error').isHidden(),true,'Application reported an error');await app.screenshot({path:'/tmp/crazyjump-application.png'});
 const color=await app.evaluate(()=>[...document.querySelector('#graphics').getContext('2d').getImageData(128,60,1,1).data]);const p=before.palette[before.index];assert.equal(before.index,7,'Expected a sky sample at (128,60)');assert.deepEqual(color,[p&255,(p>>>8)&255,(p>>>16)&255,255],'Application and WebMSX sky pixel mismatch');
 const region=()=>app.evaluate(()=>{const d=document.querySelector('#graphics').getContext('2d').getImageData(0,0,70,135).data;return [...d]});const oldFrame=await region();await app.keyboard.press('Space');await app.waitForTimeout(500);await app.keyboard.press('Space');await app.waitForTimeout(1200);const newFrame=await region();assert.ok(newFrame.some((v,i)=>v!==oldFrame[i]),'Application screen did not change after Space');await app.screenshot({path:'/tmp/crazyjump-application-after.png'});
 console.log(JSON.stringify({sourceSha,lines:numbers.length,originalMode:state.mode,originalSpriteBefore:control.sprite.slice(0,2),originalSpriteAfter:after.sprite.slice(0,2),palette:originalPalette,skyColor:color,application:'game screen and keyboard events observed'}));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
