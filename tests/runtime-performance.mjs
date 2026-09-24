import {_electron} from 'playwright';import fs from 'node:fs/promises';import assert from 'node:assert/strict';
const id='runtime-perf-'+Date.now(),dir='projects/'+id,user='/tmp/'+id,env={...process.env,MSXLAB_USER_DATA:user};delete env.ELECTRON_RUN_AS_NODE;
const runtime=await fs.readFile('.msxlab-runtime.json');let app;
await fs.cp('projects/kings-valley',dir,{recursive:true});const project=JSON.parse(await fs.readFile(dir+'/project.json','utf8'));project.id=id;project.breakpoints=[];project.watchpoints=[];await fs.writeFile(dir+'/project.json',JSON.stringify(project));await fs.mkdir(user,{recursive:true});await fs.writeFile(user+'/workspace.json',JSON.stringify({'msxlab.language':'en','msxlab.activeProject':id}));
try{
 app=await _electron.launch({args:['.'],env});const page=await app.firstWindow();await app.evaluate(({BrowserWindow})=>{for(const w of BrowserWindow.getAllWindows())w.hide();});await page.waitForSelector('.panel-disassembler tbody tr');
 let frame=page.frames().find(f=>f.url().includes('/engine/index.html'));
 async function request(command,args){return page.evaluate(({command,args})=>new Promise((resolve,reject)=>{const f=document.querySelector('iframe[title="MSX emulator"]'),id=Math.random(),timer=setTimeout(()=>reject(Error('timeout '+command)),10000);function receive(e){if(e.source===f.contentWindow&&e.data.type==='reply'&&e.data.id===id){clearTimeout(timer);window.removeEventListener('message',receive);e.data.error?reject(Error(e.data.error)):resolve(e.data.result);}}window.addEventListener('message',receive);f.contentWindow.postMessage({source:'msxlab-ui',id,command,args},location.origin);}),{command,args});}
 await request('breakpoints',[]);await request('watchpoints',[]);await request('run');
 let s=await request('snapshot');assert.equal(s.activity.enabled,false);
 await page.evaluate(()=>{window.perfSnapshots=0;window.addEventListener('message',e=>{if(e.data?.source==='msxlab-engine'&&e.data.type==='snapshot')window.perfSnapshots++;});});
 await page.waitForTimeout(1000);assert.equal(await page.evaluate(()=>window.perfSnapshots),0,'ordinary running does not publish full snapshots');
 const before=await request('snapshot');const part=await request('readMemory',{space:'cpu',address:0x4000,length:16});assert.deepEqual(part.bytes,before.cpu.slice(0x4000,0x4010));const after=await request('snapshot');assert.equal(after.seq,before.seq+1,'range reads do not construct snapshots');
 const nativeRead=await frame.evaluate(()=>{window.perfNativeRead=WMSX.room.machine.eval('bus').read;return !window.perfNativeRead.toString().includes('activity.add');});assert(nativeRead);
 await request('activity',true);await page.waitForTimeout(650);assert((await request('snapshot')).activity.enabled);assert(await page.evaluate(()=>window.perfSnapshots)>0);await request('activity',false);
 assert(await frame.evaluate(()=>WMSX.room.machine.eval('bus').read===window.perfNativeRead),'native bus restored after collection');
 // Time an equal CPU workload from an identical King’s Valley machine state.
 const saved=await request('saveState'),results={};
 for(const active of [false,true,false]){await request('loadState',saved);await request('activity',active);await request('run');const ms=await frame.evaluate(()=>{const m=WMSX.room.machine;m.userPause(true);const c=m.eval('cpu'),start=performance.now();c.busClockPulses(1000000);return performance.now()-start;});(results[active?'collecting':'normal']??=[]).push(ms);}
 console.log('CPU workload 1,000,000 bus cycles on Kings Valley, milliseconds:',JSON.stringify(results));
 await request('activity',false);await request('pause');await page.waitForFunction(()=>document.querySelector('.backend-badge').textContent==='PAUSED');assert.equal((await request('snapshot')).status,'paused');
 console.log('PASS native default bus, opt-in counters, hook restoration, no unsolicited running snapshots, bounded reads and fresh pause snapshot');
}finally{if(app)await app.close();await fs.writeFile('.msxlab-runtime.json',runtime);await fs.rm(dir,{recursive:true,force:true});await fs.rm(user,{recursive:true,force:true});}
