// Real MSX1 PAL + browser application smoke test using the unchanged local BAS.
// Bounded playthrough using real Space key events; reports every attempt and level.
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
 if(req.url.startsWith('/src/')){const path=resolve(srcRoot,decodeURIComponent(req.url.slice(5).split('?')[0]));if(!path.startsWith(`${srcRoot}/`))throw Error('Invalid path');res.setHeader('content-type',{'.mjs':'text/javascript','.css':'text/css','.html':'text/html'}[extname(path)]??'application/octet-stream');const data=await readFile(path);if(path===resolve(appRoot,'app.mjs')){const code=data.toString();const needle='videoChanged() { scheduleDraw(); },';if(!code.includes(needle))throw Error('Missing video callback');return res.end(code.replace(needle,'videoChanged(device) { window.__testVideo=device; scheduleDraw(); },'));}return res.end(data);}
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


 // Expose video state only through the temporary test server; the project and
 // BASIC program remain untouched. Key presses are real browser input events.
 const app=await browser.newPage({viewport:{width:1024,height:768}});
 await app.goto(`${url}/src/experiments/application-basic/index.html`);
 await app.locator('#program').fill(source);await app.locator('#run').click();
 await app.waitForFunction(()=>window.__testVideo && window.__testVideo.read(6908)===17 && window.__testVideo.read((window.__testVideo.register(5)&127)*128)===119,{timeout:20000});
 const observe=async(target,isApp)=>target.evaluate(({isApp})=>{
   const winPattern='51,41,47,0,49,35,40';
   if(isApp){const v=window.__testVideo,b=(v.register(5)&127)*128;return {angle:[0,1,2,3].map(i=>v.read(6859+i)),power:[0,1,2,3].map(i=>v.read(6891+i)),sprite:[v.read(b),v.read(b+1)],level:v.read(6908),lives:v.read(6876),win:[...Array(32)].map((_,i)=>v.read(6816+i)).join(',').includes(winPattern)}}
   const v=WMSX.room.machine.eval('vdp'),r=v.eval('register'),m=v.eval('vram'),b=(r[5]&127)*128;return {angle:[...m.slice(6859,6863)],power:[...m.slice(6891,6895)],sprite:[m[b],m[b+1]],level:m[6908],lives:m[6876],win:[...m.slice(6816,6848)].join(',').includes(winPattern)};
 },{isApp});
 const waitGauge=async(target,isApp,base,kind)=>{await target.waitForFunction(({isApp,base,kind})=>{const v=isApp?window.__testVideo:null,m=isApp?null:WMSX.room.machine.eval('vdp').eval('vram'),a=[0,1,2,3].map(i=>isApp?v.read(base+i):m[base+i]);return kind==='angle'?a[0]===15&&a[1]===15&&a[2]>=12&&a[2]<=14&&a[3]===11:a[0]===15&&a[1]===15&&a[2]===15&&a[3]>=14},{isApp,base,kind},{timeout:8000});};
 const waitValue=async(target,isApp,base,n)=>target.waitForFunction(({isApp,base,n})=>{const v=isApp?window.__testVideo:null,m=isApp?null:WMSX.room.machine.eval('vdp').eval('vram');return [0,1,2,3].every(i=>(isApp?v.read(base+i):m[base+i])===11+Math.min(4,Math.max(0,n-i*4)));},{isApp,base,n},{timeout:20000});
 const tap=async target=>{await target.keyboard.down('Space');await target.waitForTimeout(100);await target.keyboard.up('Space');};
 const waitChange=async(target,isApp,base,previous)=>target.waitForFunction(({isApp,base,previous})=>{const v=isApp?window.__testVideo:null,m=isApp?null:WMSX.room.machine.eval('vdp').eval('vram');return [0,1,2,3].some((i)=>(isApp?v.read(base+i):m[base+i])!==previous[i]);},{isApp,base,previous},{timeout:8000});
 // Both versions wait for actual motion followed by a stable character, rather
 // than using version-specific fixed delays or changing the machine clock.
 async function waitLanding(target,isApp,before,deadline) {
  let last=before, changed=false, lastMove=Date.now();
  while(Date.now()<deadline) {
   await target.waitForTimeout(100);const current=await observe(target,isApp);
   if(current.win || current.level!==before.level)return current;
   if(current.sprite[0]!==last.sprite[0] || current.sprite[1]!==last.sprite[1]) {changed=true;lastMove=Date.now();}
   last=current;
   if(changed && Date.now()-lastMove>=1000)return current;
  }
  return last;
 }
 async function exercise(target,isApp,max){
  await target.bringToFront();const observed=[],deadline=Date.now()+Number(process.env.MSX_BASIC_CRAZYJUMP_DURATION_MS ?? 300000);
  try {for(let jump=0;jump<max && Date.now()<deadline;jump++) {
   const before=await observe(target,isApp);
   if(jump)await waitChange(target,isApp,6859,before.angle);
   const shortJump=before.level===19&&before.sprite[1]<40;
   const angleN=shortJump?7:before.level===19?7:null;
   const powerN=shortJump?4:null;
   if(angleN===null)await waitGauge(target,isApp,6859,'angle');else await waitValue(target,isApp,6859,angleN);
   const beforeAngle=await observe(target,isApp);await tap(target);
   await waitChange(target,isApp,6891,beforeAngle.power);if(powerN===null)await waitGauge(target,isApp,6891,'power');else await waitValue(target,isApp,6891,powerN);const beforeJump=await observe(target,isApp);await tap(target);
   const snapshot=await waitLanding(target,isApp,beforeJump,deadline);observed.push({jump:jump+1,angleN,powerN,before,beforeAngle,beforeJump,...snapshot});console.log(JSON.stringify({version:isApp?'application':'webmsx',jump:jump+1,angleN,powerN,before,beforeAngle,beforeJump,...snapshot}));
   if(snapshot.win)break;
  }} catch(error) {console.log(JSON.stringify({version:isApp?'application':'webmsx',reason:error.message,current:await observe(target,isApp)}));}
  return observed;
 }
 const application=await exercise(app,true,150);
 const original=process.env.MSX_BASIC_CRAZYJUMP_REFERENCE === '1' ? await exercise(page,false,150) : [];
 console.log(JSON.stringify({original,application,originalFirstLevelPassed:original.some(x=>x.level>=18&&x.level<=24),applicationFirstLevelPassed:application.some(x=>x.level>=18&&x.level<=24),originalWin:original.some(x=>x.win),applicationWin:application.some(x=>x.win),note:'Real key presses only; no source or memory modifications; normal gameplay clock; VRAM exposed only by temporary test server; check win before claiming full completion'}));
} finally {if(browser)await browser.close();await new Promise(r=>server.close(r));}
