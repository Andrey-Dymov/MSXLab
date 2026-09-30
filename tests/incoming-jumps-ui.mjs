import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createServer} from 'vite';import {chromium} from 'playwright';
const fixture='tests/.incoming-jumps-preview.tsx';
await fs.writeFile(fixture,`import React from 'react';import {createRoot} from 'react-dom/client';import {LabelsPanel} from '/src/components/LabelsPanel';import {DisassemblerPanel} from '/src/components/DisassemblerPanel';import {store} from '/src/state/debugger';import {PanelActions} from '/src/state/panelActions';
const cpu=Array(65536).fill(0);cpu[0x8200]=0xc9;[0xc2,0,0x82,0x28,0xf7,0x18,0xf5,0x10,0xf3,0xcd,0,0x82].forEach((b,i)=>cpu[0x8204+i]=b);const labels=Array.from({length:220},(_,i)=>({id:'label-'+i,type:'LABEL',space:'cpu',address:0x8000+i*4,end:0x8003+i*4,name:'PROC_'+i,title:'Тестовая процедура',comment:''}));
window.desktop={listMemoryFiles:async()=>[]};store.set({project:{id:'fixture',labels,breakpoints:[],files:[]},snapshot:{cpu,registers:{PC:0x8200},pages:[],memorySlots:{columns:[]}},selected:0x8200,space:'cpu'});document.documentElement.dataset.theme='light';createRoot(document.getElementById('fixture')).render(<PanelActions.Provider value={(kind,preferences)=>{window.lastOpened={kind,preferences};window.dispatchEvent(new CustomEvent('msxlab:reveal-label',{detail:preferences.revealLabelId}));}}><div style={{display:'flex',height:'100vh'}}><section className="panel-body panel-labels" style={{width:'45%'}}><LabelsPanel/></section><section className="panel-body" style={{width:'55%'}}><DisassemblerPanel/></section></div></PanelActions.Provider>);`);
await fs.writeFile('tests/.incoming-jumps-test.html','<html><head><link rel="icon" href="data:,"><link rel="stylesheet" href="/src/styles.css"></head><body><div id="fixture"></div><script type="module" src="/tests/.incoming-jumps-preview.tsx"></script></body></html>');
let browser,server;
try{
 server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();
 const bundled=chromium.executablePath();const executablePath=await fs.access(bundled).then(()=>bundled).catch(()=>process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');browser=await chromium.launch({executablePath,headless:true});const page=await browser.newPage({viewport:{width:1280,height:700}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});await page.goto(server.resolvedUrls.local[0]+'tests/.incoming-jumps-test.html');await page.locator('[data-address="33280"]').waitFor({timeout:10000}).catch(async error=>{console.log('Browser errors:',errors);console.log((await page.locator('body').innerText()).slice(0,1000));throw error;});


 await page.locator('[data-address="33280"]').click();await page.mouse.move(5,5);
 const sources=await page.locator('.reference-source').evaluateAll(rows=>rows.map(r=>Number(r.dataset.address)));
 assert.deepEqual(sources,[0x8204,0x8207,0x8209,0x820b,0x820d],'Highlight JP NZ, JR Z, JR, DJNZ and CALL sources');
 assert.ok((await page.locator('[data-address="33293"]').getAttribute('class')).includes('reference-source'),'CALL must be highlighted too');
 await page.locator('[data-address="33284"]').hover();assert.equal(await page.locator('.reference-source').count(),0,'Hover must follow hovered instruction');assert.ok((await page.locator('[data-address="33280"]').getAttribute('class')).includes('reference-target'),'Existing yellow destination highlight must remain');
 await page.mouse.move(5,5);assert.equal(await page.locator('.reference-source').count(),5,'Leaving hover restores selected destination');
 assert.deepEqual(errors,[]);console.log('PASS incoming local jump highlighting: multiple conditional and unconditional sources, hover/selection, CALL inclusion, outgoing highlight preserved');

}finally{await browser?.close();await server?.close();await fs.unlink(fixture).catch(()=>{});await fs.unlink('tests/.incoming-jumps-test.html').catch(()=>{});}
