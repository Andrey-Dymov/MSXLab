import {_electron} from 'playwright';
import fs from 'node:fs/promises';
import assert from 'node:assert/strict';
const stamp=Date.now(),id='duad-ui-'+stamp,profile='/tmp/msxlab-duad-ui-'+stamp,dir=new URL('../projects/'+id+'/',import.meta.url);
const runtimeFile=new URL('../.msxlab-runtime.json',import.meta.url);let oldRuntime;try{oldRuntime=await fs.readFile(runtimeFile);}catch{}
await fs.cp(new URL('../projects/kings-valley/',import.meta.url),dir,{recursive:true});
const project=JSON.parse(await fs.readFile(new URL('project.json',dir),'utf8'));project.id=id;project.name='DUAD UI test';project.breakpoints=[];
project.labels=[{id:'known',name:'KNOWN_RETURN',address:0xc00c,end:0xc00c,space:'cpu',type:'PROC',comment:'Existing procedure',title:'Existing title',description:'Existing details'},{id:'hello',name:'HELLO',address:0xc00f,end:0xc014,space:'cpu',type:'DATA MSG',dataFormat:'ascii',comment:'String'},{id:'words',name:'WORDS',address:0xc015,end:0xc018,space:'cpu',type:'DATA DW',dataFormat:'hex16le',comment:'Words'}];
await fs.writeFile(new URL('project.json',dir),JSON.stringify(project));
await fs.mkdir(profile,{recursive:true});await fs.writeFile(profile+'/workspace.json',JSON.stringify({'msxlab.language':'en','msxlab.theme':'light'}));
const env={...process.env,MSXLAB_USER_DATA:profile};delete env.ELECTRON_RUN_AS_NODE;
let app;const errors=[];
async function api(command,args={}){const runtime=JSON.parse(await fs.readFile(runtimeFile,'utf8'));const json=await(await fetch(runtime.url,{method:'POST',headers:{Authorization:'Bearer '+runtime.token,'Content-Type':'application/json'},body:JSON.stringify({command,args})})).json();if(json.error)throw Error(json.error);return json.result;}
try{
 app=await _electron.launch({args:['.'],env});const page=await app.firstWindow();page.setDefaultTimeout(10000);page.on('pageerror',e=>errors.push(e.message));
 await page.waitForSelector('.panel-disassembler tbody tr');await api('loadProject',{id});await page.waitForTimeout(3000);await api('pause');
 const bytes=[0xcd,0x0d,0xc0,0x21,0x0f,0xc0,0x18,4,1,2,3,4,0xc9,0xc9,0,72,69,76,76,79,0,0x34,0x12,0x78,0x56,0];
 await api('writeMemory',{space:'cpu',address:0xc000,bytes});
 await page.getByRole('button',{name:'Panels',exact:true}).click();await page.getByRole('button',{name:'DUAD · Listing',exact:true}).click();
 const panel=page.locator('.panel-duad');await panel.getByLabel('DUAD начало').fill('C000');await panel.getByLabel('DUAD конец').fill('C019');await panel.getByRole('button',{name:'Сформировать',exact:true}).click();
 await panel.getByRole('button',{name:/^Листинг ·/}).waitFor();assert((await panel.innerText()).includes('DEFB'));assert((await panel.innerText()).includes('1234H'));assert((await panel.innerText()).includes('CALL'));
 assert(!(await panel.locator('tbody').innerText()).includes('DEFB\t\tDEFB'),'readable avoids original repeated directive');
 const save=panel.getByRole('button',{name:/^Сохранить метки/});assert(await save.isEnabled());await save.click();await panel.getByRole('status').filter({hasText:'Сохранено новых меток: 1.'}).waitFor();
 const saved=JSON.parse(await fs.readFile(new URL('project.json',dir),'utf8'));assert.deepEqual(saved.labels.find(l=>l.id==='known'),project.labels[0]);assert.equal(saved.labels.filter(l=>l.address===0xc00d).length,1);assert.equal(saved.labels.find(l=>l.address===0xc00d).name,'L0C00D');assert.equal(saved.labels.find(l=>l.address===0xc00d).type,'LABEL');assert(await save.isDisabled());
 await panel.getByRole('button',{name:/^Символы ·/}).click();assert((await panel.innerText()).includes('L0C00D'));assert((await panel.innerText()).includes('KNOWN_'));
 await panel.getByRole('button',{name:'$C00D',exact:true}).click();assert.equal((await api('readDisassembly',{address:0xc00d,limit:1})).rows[0].address,0xc00d);
 await page.getByRole('button',{name:'Panels',exact:true}).click();await page.getByRole('button',{name:'DUAD · Listing',exact:true}).click();
 await panel.getByLabel('DUAD начало').fill('FFFF');await panel.getByRole('button',{name:'Сформировать',exact:true}).click();await panel.getByRole('alert').filter({hasText:'Конец диапазона'}).waitFor();
 await panel.getByLabel('DUAD начало').fill('C000');await panel.locator('summary').filter({hasText:'Настройки и типы данных'}).click();await panel.getByLabel('DUAD смещение').fill('0001');await panel.getByRole('button',{name:'Сформировать',exact:true}).click();await page.waitForTimeout(100);assert(await save.isDisabled(),'offset labels cannot be saved into wrong CPU addresses');
 await panel.getByLabel('DUAD смещение').fill('0000');await panel.getByRole('button',{name:'Сформировать',exact:true}).click();
 await panel.getByRole('button',{name:/^Листинг ·/}).click();await panel.getByRole('button',{name:'Сохранить .asm',exact:true}).click();await panel.getByRole('status').filter({hasText:'Листинг сохранён:'}).waitFor();const files=await fs.readdir(new URL('research/exports/',dir));const asm=files.find(f=>/^duad-.*\.asm$/.test(f));assert(asm);const exported=await fs.readFile(new URL('research/exports/'+asm,dir),'utf8');assert(exported.includes('ORG\t0C000H'));assert(exported.includes('DEFW\t1234H'));
 assert.deepEqual(errors,[]);await page.screenshot({path:'work/duad-ui.png'});
 console.log('PASS DUAD UI: live CPU code, typed data, readable listing, alias handling, persisted auto-labels without overwrites, navigation, invalid bounds, shifted-address protection and .asm export');
}catch(e){if(app){const page=await app.firstWindow();await page.screenshot({path:'work/duad-ui-failure.png'});}throw e;}finally{await app?.close();await fs.rm(profile,{recursive:true,force:true});await fs.rm(dir,{recursive:true,force:true});if(oldRuntime)await fs.writeFile(runtimeFile,oldRuntime);}
