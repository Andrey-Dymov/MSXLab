import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createServer} from 'vite';import {chromium} from 'playwright';
const fixture='tests/.assembly-label-preview.tsx';
await fs.writeFile(fixture,`import React from 'react';import {createRoot} from 'react-dom/client';import {LabelsPanel} from '/src/components/LabelsPanel';import {DisassemblerPanel} from '/src/components/DisassemblerPanel';import {store} from '/src/state/debugger';import {PanelActions} from '/src/state/panelActions';
const cpu=Array(65536).fill(0);cpu[0x8200]=0xc9;const labels=Array.from({length:220},(_,i)=>({id:'label-'+i,type:'PROC',space:'cpu',address:0x8000+i*4,end:0x8003+i*4,name:'PROC_'+i,title:'Тестовая процедура',comment:''}));
window.desktop={listMemoryFiles:async()=>[]};store.set({project:{id:'fixture',labels,breakpoints:[],files:[]},snapshot:{cpu,registers:{PC:0x8200},pages:[],memorySlots:{columns:[]}},selected:0x8200,space:'cpu'});document.documentElement.dataset.theme='light';createRoot(document.getElementById('fixture')).render(<PanelActions.Provider value={(kind,preferences)=>{window.lastOpened={kind,preferences};window.dispatchEvent(new CustomEvent('msxlab:reveal-label',{detail:preferences.revealLabelId}));}}><div style={{display:'flex',height:'100vh'}}><section className="panel-body panel-labels" style={{width:'45%'}}><LabelsPanel/></section><section className="panel-body" style={{width:'55%'}}><DisassemblerPanel/></section></div></PanelActions.Provider>);`);
await fs.writeFile('tests/.assembly-label-test.html','<html><head><link rel="icon" href="data:,"><link rel="stylesheet" href="/src/styles.css"></head><body><div id="fixture"></div><script type="module" src="/tests/.assembly-label-preview.tsx"></script></body></html>');
let browser,server;
try{
 server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();
 const bundled=chromium.executablePath();const executablePath=await fs.access(bundled).then(()=>bundled).catch(()=>process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');browser=await chromium.launch({executablePath,headless:true});const page=await browser.newPage({viewport:{width:1280,height:700}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});await page.goto(server.resolvedUrls.local[0]+'tests/.assembly-label-test.html');await page.locator('[data-address="33280"]').waitFor({timeout:10000}).catch(async error=>{console.log('Browser errors:',errors);console.log((await page.locator('body').innerText()).slice(0,1000));throw error;});

 await page.locator('[data-address="33280"]').click({button:'right'});
 await page.getByRole('menuitem',{name:'Показать в списке меток',exact:true}).click();
 assert.deepEqual(await page.evaluate(()=>window.lastOpened),{kind:'labels',preferences:{revealLabelId:'label-128'}});
 const list=page.locator('.panel-labels .data-scroll'),row=page.locator('[data-label-id="label-128"]');await row.waitFor();assert.ok(await row.evaluate(el=>el.classList.contains('label-revealed-row')));
 const rect=await row.boundingBox(),view=await list.boundingBox();assert.ok(rect.y>=view.y&&rect.y+rect.height<=view.y+view.height,'Target label must be visible');
 const scroll=await list.evaluate(el=>el.scrollTop);await page.evaluate(()=>window.dispatchEvent(new CustomEvent('msxlab:reveal-label',{detail:'label-128'})));await page.waitForTimeout(100);assert.equal(await list.evaluate(el=>el.scrollTop),scroll,'Visible label must not move');
 await page.evaluate(()=>window.dispatchEvent(new CustomEvent('msxlab:reveal-label',{detail:'label-219'})));await page.locator('[data-label-id="label-219"]').waitFor();assert.ok(await page.locator('[data-label-id="label-219"]').evaluate(el=>el.classList.contains('label-revealed-row')),'Label beyond initial page must be rendered');
 assert.deepEqual(errors,[]);console.log('PASS assembler context menu and label reveal: visible, no extra scroll, beyond initial page');

}finally{await browser?.close();await server?.close();await fs.unlink(fixture).catch(()=>{});await fs.unlink('tests/.assembly-label-test.html').catch(()=>{});}
