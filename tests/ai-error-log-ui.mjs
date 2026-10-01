import assert from 'node:assert/strict';
import fs from 'node:fs/promises';
import {createServer} from 'vite';
import {chromium} from 'playwright';
const file='tests/.ai-error-log-preview.tsx',html='tests/.ai-error-log-preview.html';
await fs.writeFile(file,`import React from 'react';import {createRoot} from 'react-dom/client';import {AiSettings} from '/src/components/AiSettings';window.logMode='initial';window.openCalls=0;window.readCalls=0;window.desktop={readAiConfig:async()=>({enabled:false,baseUrl:'',models:[],hasKey:false}),readAiLog:async()=>{window.readCalls++;if(window.logMode==='error')throw Error('Журнал недоступен');return {path:'/fixture/user-data/logs/ai-errors.jsonl',entries:window.logMode==='empty'?[]:[{timestamp:'2026-10-01T10:00:00Z',kind:'http-error',module:'Разбор команд',stage:'Часть 2 из 4',status:429,requestChars:18000,error:window.logMode==='updated'?'Обновлённая ошибка':'Превышен лимит запросов'}]};},openAiLog:async()=>{window.openCalls++;return true;}};createRoot(document.getElementById('root')).render(<AiSettings/>);`);
await fs.writeFile(html,'<html><head><link rel="stylesheet" href="/src/styles.css"></head><body><div id="root"></div><script type="module" src="/tests/.ai-error-log-preview.tsx"></script></body></html>');
let server,browser;
try{
 server=await createServer({server:{host:'127.0.0.1',port:0}});await server.listen();
 browser=await chromium.launch({executablePath:'/Applications/Google Chrome.app/Contents/MacOS/Google Chrome',headless:true});
 const page=await browser.newPage(),errors=[];page.on('pageerror',e=>errors.push(e.message));
 await page.goto(server.resolvedUrls.local[0]+html);await page.locator('.ai-settings summary').click();
 await page.getByRole('button',{name:'Журнал ошибок ИИ',exact:true}).click();
 const dialog=page.getByRole('dialog',{name:'Журнал ошибок ИИ'});await dialog.waitFor();
 await dialog.getByText('/fixture/user-data/logs/ai-errors.jsonl',{exact:true}).waitFor();
 let text=await dialog.locator('pre').textContent();assert(text.includes('Превышен лимит запросов'));assert(text.includes('18000'));assert(text.includes('429'));assert(text.includes('Часть 2 из 4'));
 await dialog.getByRole('button',{name:'Показать файл',exact:true}).click();assert.equal(await page.evaluate(()=>window.openCalls),1);
 await page.evaluate(()=>window.logMode='updated');await dialog.getByRole('button',{name:'Обновить журнал',exact:true}).click();await page.waitForFunction(()=>document.querySelector('[role="dialog"] pre')?.textContent.includes('Обновлённая ошибка'));
 await page.evaluate(()=>window.logMode='empty');await dialog.getByRole('button',{name:'Обновить журнал',exact:true}).click();await dialog.getByText('Ошибок пока нет.',{exact:true}).waitFor();
 await page.evaluate(()=>window.logMode='error');await dialog.getByRole('button',{name:'Обновить журнал',exact:true}).click();await dialog.getByRole('alert').waitFor();assert((await dialog.getByRole('alert').textContent()).includes('Журнал недоступен'));
 await page.evaluate(()=>window.logMode='initial');await dialog.getByRole('button',{name:'Обновить журнал',exact:true}).click();await page.waitForFunction(()=>!document.querySelector('[role="alert"]'));assert.equal(await page.evaluate(()=>window.readCalls),5);
 await dialog.getByRole('button',{name:'Закрыть',exact:true}).click();assert.equal(await page.getByRole('dialog').count(),0);assert.deepEqual(errors,[]);
 console.log('PASS AI error log UI: settings entry, diagnostics/path/sizes, refreshed errors, empty/error recovery and show-file action');
}finally{await browser?.close();await server?.close();await fs.unlink(file).catch(()=>{});await fs.unlink(html).catch(()=>{});}
