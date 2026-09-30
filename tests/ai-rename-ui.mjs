import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createServer} from 'vite';import {chromium} from 'playwright';
const fixture='tests/.ai-rename-preview.tsx';
await fs.writeFile(fixture,`import React from 'react';import {createRoot} from 'react-dom/client';import {LabelsPanel} from '/src/components/LabelsPanel';import {DisassemblerPanel} from '/src/components/DisassemblerPanel';import {store} from '/src/state/debugger';import {PanelActions} from '/src/state/panelActions';
const cpu=Array(65536).fill(0);cpu[0x8200]=0xc9;cpu[0x8204]=0xcd;cpu[0x8205]=0;cpu[0x8206]=0x82;cpu[0x8207]=0xc9;const labels=Array.from({length:220},(_,i)=>({id:'label-'+i,type:'PROC',space:'cpu',address:0x8000+i*4,end:0x8003+i*4,name:'PROC_'+i,title:'Тестовая процедура',comment:''}));
window.desktop={listMemoryFiles:async()=>[],saveProject:async()=>true,suggestLabelNames:async()=>({names:[{name:'RENAMED_PROCEDURE',reason:'Новое имя'}]})};store.set({project:{id:'fixture',labels,breakpoints:[],files:[]},snapshot:{cpu,registers:{PC:0x8200},pages:[],memorySlots:{columns:[]}},selected:0x8200,space:'cpu'});document.documentElement.dataset.theme='light';createRoot(document.getElementById('fixture')).render(<PanelActions.Provider value={(kind,preferences)=>{window.lastOpened={kind,preferences};window.dispatchEvent(new CustomEvent('msxlab:reveal-label',{detail:preferences.revealLabelId}));}}><div style={{display:'flex',height:'100vh'}}><section className="panel-body panel-labels" style={{width:'45%'}}><LabelsPanel/></section><section className="panel-body" style={{width:'55%'}}><DisassemblerPanel/></section></div></PanelActions.Provider>);`);
await fs.writeFile('tests/.ai-rename-test.html','<html><head><link rel="icon" href="data:,"><link rel="stylesheet" href="/src/styles.css"></head><body><div id="fixture"></div><script type="module" src="/tests/.ai-rename-preview.tsx"></script></body></html>');
let browser,server;
try{
 server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();
 const bundled=chromium.executablePath();const executablePath=await fs.access(bundled).then(()=>bundled).catch(()=>process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');browser=await chromium.launch({executablePath,headless:true});const page=await browser.newPage({viewport:{width:1280,height:700}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});await page.goto(server.resolvedUrls.local[0]+'tests/.ai-rename-test.html');await page.locator('[data-address="33280"]').waitFor({timeout:10000}).catch(async error=>{console.log('Browser errors:',errors);console.log((await page.locator('body').innerText()).slice(0,1000));throw error;});


 const label=page.locator('[data-label-id="label-128"]');await label.waitFor();
 await label.getByRole('button',{name:'ИИ название PROC_128',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'ИИ название',exact:true});await dialog.getByText('RENAMED_PROCEDURE',{exact:true}).waitFor();await dialog.getByRole('button',{name:'Сохранить',exact:true}).click();
 await page.locator('.panel-body:not(.panel-labels) .assembly-label').filter({hasText:'RENAMED_PROCEDURE:'}).waitFor();
 const command=page.locator('[data-address="33284"] .assembly-command-code');assert.ok((await command.innerText()).includes('RENAMED_PROCEDURE'),'CALL must reflect rename without another snapshot');
 assert.ok((await label.innerText()).includes('RENAMED_PROCEDURE'));assert.deepEqual(errors,[]);console.log('PASS AI rename immediately refreshes assembler entry and CALL without emulator frames');

}finally{await browser?.close();await server?.close();await fs.unlink(fixture).catch(()=>{});await fs.unlink('tests/.ai-rename-test.html').catch(()=>{});}
