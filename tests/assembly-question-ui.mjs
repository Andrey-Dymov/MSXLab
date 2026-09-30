import assert from 'node:assert/strict';import fs from 'node:fs/promises';import {createServer} from 'vite';import {chromium} from 'playwright';
const fixture='tests/.assembly-question-preview.tsx';
await fs.writeFile(fixture,`import React from 'react';import {createRoot} from 'react-dom/client';import {SelectionActions} from '/src/components/SelectionActions';import {store} from '/src/state/debugger';import {disassemble} from '/src/backend/disassemble';
const cpu=Array(65536).fill(0);cpu[0x2000]=0xcd;cpu[0x2001]=0;cpu[0x2002]=0x30;cpu[0x2003]=0xc9;cpu[0x3000]=0xc9;const labels=[{id:'root',type:'PROC',space:'cpu',address:0x2000,end:0x2003,name:'ROOT_PROC',title:'Основная процедура',comment:'Описание процедуры'},{id:'callee',type:'PROC',space:'cpu',address:0x3000,end:0x3000,name:'CALLEE_PROC',comment:'Вызываемая процедура'}];
window.desktop={askAssembly:async input=>{window.questionInput=input;return {text:'Ответ на вопрос по коду'};},analyzeAssembly:async context=>{window.analysisContext=context;return {text:'Итог анализа'};}};store.set({project:{id:'fixture',labels,breakpoints:[]},snapshot:{cpu,registers:{PC:0x2000},pages:[],memorySlots:{columns:[]}},selected:0x2000,space:'cpu'});document.documentElement.dataset.theme='light';window.testStore=store;function Test(){const scroll=React.useRef(null);return <section className="panel-body" style={{height:'100vh'}}><div ref={scroll} style={{height:500}}/><SelectionActions scrollContainer={scroll} rows={disassemble(cpu,0x2000,2).map(r=>({...r,kind:'code',labels:[]}))}/></section>};createRoot(document.getElementById('fixture')).render(<Test/>);`);
await fs.writeFile('tests/.assembly-question-test.html','<html><head><link rel="icon" href="data:,"><link rel="stylesheet" href="/src/styles.css"></head><body><div id="fixture"></div><script type="module" src="/tests/.assembly-question-preview.tsx"></script></body></html>');
let browser,server;
try{
 server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();
 const bundled=chromium.executablePath();const executablePath=await fs.access(bundled).then(()=>bundled).catch(()=>process.env.CHROME_PATH||'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome');browser=await chromium.launch({executablePath,headless:true});const page=await browser.newPage({viewport:{width:1280,height:700}});const errors=[];page.on('pageerror',e=>errors.push(e.message));page.on('console',msg=>{if(msg.type()==='error')errors.push(msg.text());});await page.goto(server.resolvedUrls.local[0]+'tests/.assembly-question-test.html');await page.getByRole('menuitem',{name:'Повторный анализ ИИ',exact:true}).waitFor({timeout:10000});
 await page.getByRole('menuitem',{name:'Запрос ИИ',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Запрос ИИ',exact:true});assert.equal(await page.evaluate(()=>window.questionInput),undefined,'Must not send automatically');
 await dialog.getByRole('textbox',{name:'Ваш вопрос',exact:true}).fill('Зачем здесь вызывается процедура?');
 await dialog.getByRole('button',{name:'Отправить',exact:true}).click();await page.getByText('Ответ на вопрос по коду',{exact:true}).waitFor();
 const input=await page.evaluate(()=>window.questionInput);assert.equal(input.question,'Зачем здесь вызывается процедура?');assert.ok(input.context.includes('ROOT_PROC'));assert.ok(input.context.includes('CALLEE_PROC'));
 await dialog.getByRole('button',{name:'Закрыть',exact:true}).click();
 await page.getByRole('menuitem',{name:'Повторный анализ ИИ',exact:true}).click();await page.getByRole('dialog',{name:'Анализ ассемблера',exact:true}).waitFor();
 assert.equal(await page.evaluate(()=>window.analysisContext),input.context,'Question and analysis must receive identical context');
 await page.getByRole('button',{name:'Отмена',exact:true}).click();
 assert.equal(await page.evaluate(()=>window.testStore.get().project.labels.length),2,'Question must not change labels');
 await page.evaluate(()=>window.testStore.set({project:{...window.testStore.get().project,labels:[]}}));await page.getByRole('menuitem',{name:'Проанализировать ИИ',exact:true}).waitFor();
 assert.deepEqual(errors,[]);console.log('PASS selection question: manual submit, answer, same analysis context, repeat-analysis caption, no label writes');

}finally{await browser?.close();await server?.close();await fs.unlink(fixture).catch(()=>{});await fs.unlink('tests/.assembly-question-test.html').catch(()=>{});}
