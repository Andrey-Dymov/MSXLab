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
const sliceOverride=process.env.MSX_BASIC_TEST_SLICE === undefined ? null : Number(process.env.MSX_BASIC_TEST_SLICE);
if(sliceOverride!==null && (!Number.isInteger(sliceOverride)||sliceOverride<1))throw Error('MSX_BASIC_TEST_SLICE must be a positive integer');
const html='<html><div id="wmsx"><div id="wmsx-screen"></div></div><script src="/wmsx.js"></script><script>WMSX.AUTO_START=false;WMSX.MACHINE="MSX1E";WMSX.PRESETS="NODISK";WMSX.SCREEN_FULLSCREEN_MODE=-2;WMSX.SCREEN_CONTROL_BAR=0;WMSX.AUTO_POWER_ON_DELAY=0;WMSX.start();</script></html>';
const server=createServer(async(req,res)=>{try{
 if(req.url==='/wmsx.js'){res.setHeader('content-type','text/javascript');return res.end(engine);}
 if(req.url.startsWith('/src/')){const path=resolve(srcRoot,decodeURIComponent(req.url.slice(5).split('?')[0]));if(!path.startsWith(`${srcRoot}/`))throw Error('Invalid path');res.setHeader('content-type',{'.mjs':'text/javascript','.css':'text/css','.html':'text/html'}[extname(path)]??'application/octet-stream');let body=await readFile(path);if(path===resolve(appRoot,'app.mjs')) {const text=body.toString();const marker='videoChanged() { scheduleDraw(); },';if(!text.includes(marker))throw Error('Missing app instrumentation point');const instrumented=text.replace(marker,'videoChanged(device) { window.__speedVideo=device; scheduleDraw(); },');body=Buffer.from(instrumented);}if(path===resolve(appRoot,'runtime.mjs') && sliceOverride!==null){let text=body.toString();const marker='machine.runSlice(sliceSize)';if(!text.includes(marker))throw Error('Missing runtime slice point');text=text.replace(marker,`machine.runSlice(machine.state.screenMode===2 && (machine.state.msxVideo.register(1)&0x40) ? ${sliceOverride} : 1000)`);body=Buffer.from(text);}return res.end(body);}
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
  state=await page.evaluate(()=>{const m=WMSX.room.machine,b=m.eval('bus'),v=m.eval('vdp');const word=a=>b.read(a)|(b.read(a+1)<<8);let p=word(0xf676),lines=[],seen=new Set();while(p>=0x8000&&p<0xf000&&!seen.has(p)&&lines.length<1000){seen.add(p);const n=word(p);if(!n)break;lines.push(word(p+2));p=n;}const vr=v.eval('vram'),r=v.eval('register'),sprite=(r[5]&127)*128;return {lines,line:word(0xf41c),mode:b.read(0xfcaf),r1:r[1],sprite:[vr[sprite],vr[sprite+1]],level:vr[6908]};});
  if(state.lines.length===numbers.length&&state.mode===2&&(state.r1&64)&&state.sprite[0]===119&&state.sprite[1]===8&&state.level===17)break;
 }
 if(!state || state.lines.length!==numbers.length || state.mode!==2 || !(state.r1&64) || state.sprite[0]!==119 || state.sprite[1]!==8 || state.level!==17) console.error('Reference readiness:',JSON.stringify(state && {loaded:state.lines.length,expected:numbers.length,line:state.line,mode:state.mode,r1:state.r1,sprite:state.sprite,level:state.level}));
 assert.deepEqual(state.lines,numbers,'Not all source lines loaded unmodified');assert.equal(state.mode,2,'Reference did not enter SCREEN 2');assert.ok(state.r1&64,'Reference display still disabled');assert.deepEqual(state.sprite,[119,8],'Reference first sprite not initialized');assert.equal(state.level,17,'Reference first level not initialized');

 // Measure the animated ANGLE indicator for both interpreters on the same host.
 // This is a visual sampling probe, not proof of cycle accuracy.
 const app=await browser.newPage({viewport:{width:1024,height:768}});
 await app.goto(`${url}/src/experiments/application-basic/index.html`);
 await app.locator('#program').fill(source);const appStart=Date.now();await app.locator('#run').click();
 await app.waitForFunction(()=>{const c=document.querySelector('#graphics');if(c.hidden)return false;const d=c.getContext('2d').getImageData(0,0,256,192).data;let count=0;for(let i=0;i<d.length;i+=4)if(d[i]+d[i+1]+d[i+2]>0)count++;let white=0;for(let y=119;y<136;y++)for(let x=8;x<24;x++){const i=(y*256+x)*4;if(d[i]>240&&d[i+1]>240&&d[i+2]>240)white++;}return count>15000&&white>2},null,{timeout:sliceOverride!==null&&sliceOverride<=10?60000:20000});
 const appLoadMs=Date.now()-appStart;await app.waitForFunction(()=>!!window.__speedVideo,{timeout:10000});
 let original=[],application=[];
 const getReferenceSprite=()=>page.evaluate(()=>{const v=WMSX.room.machine.eval('vdp'),r=v.eval('register'),m=v.eval('vram'),base=(r[5]&127)*128;return [...m.slice(base,base+2)]});
 const getAppRegion=()=>app.evaluate(()=>{const d=document.querySelector('#graphics').getContext('2d').getImageData(0,0,70,135).data;let h=2166136261;for(let i=0;i<d.length;i+=4)h=Math.imul(h^d[i]^d[i+1]<<8^d[i+2]<<16,16777619)>>>0;return h});
 const tap=async target=>{await target.keyboard.down('Space');await target.waitForTimeout(120);await target.keyboard.up('Space');};
 // Only the foreground tab reliably receives requestAnimationFrame and key events.
 await page.bringToFront(); await page.waitForTimeout(100);
 const originalStart=Date.now();
 for(let i=0;i<200;i++) {original.push(await page.evaluate(()=>{const v=WMSX.room.machine.eval('vdp').eval('vram');return [...v.slice(6859,6863)].join(',')}));await page.waitForTimeout(10);}
 const originalMs=Date.now()-originalStart;
 await app.bringToFront(); await app.waitForTimeout(100);
 const applicationStart=Date.now();
 for(let i=0;i<200;i++) {application.push(await app.evaluate(()=>[0,1,2,3].map(i=>window.__speedVideo.read(6859+i)).join(',')));await app.waitForTimeout(10);}
 const applicationMs=Date.now()-applicationStart;
 const transitions=a=>a.reduce((n,v,i)=>n+(i>0&&v!==a[i-1]?1:0),0);
 const result={samples:original.length,targetIntervalMs:10,originalMs,applicationMs,originalChanges:transitions(original),applicationChanges:transitions(application),originalValues:[...new Set(original)].length,applicationValues:[...new Set(application)].length};
 result.sliceOverride=sliceOverride;result.appLoadMs=appLoadMs;result.originalExample=original.slice(0,12);result.applicationExample=application.slice(0,12);result.note='Same four VRAM bytes sampled at approximately 10 ms; not cycle-accurate';console.log(JSON.stringify(result));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
