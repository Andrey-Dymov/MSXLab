import assert from 'node:assert/strict';
import {createServer} from 'vite';
const server=await createServer({server:{middlewareMode:true}});
try{
 const {generateModulePseudocode:generate,validateModulePseudocode:validate}=await server.ssrLoadModule('/src/backend/module-pseudocode.ts');
 const input={overview:'Модуль TEXT; READ_TEXT; TEXT_DATA',chunks:['SOURCE_FIRST '+ 'x'.repeat(18000),'SOURCE_LAST'],codeCount:2,dataCount:1,unavailable:0,stamp:'test'};
 const valid='function TEXT() {\n  // Подготавливает данные модуля.\n  let TEXT_DATA;\n  // Тут обработка действия READ_TEXT.\n  READ_TEXT();\n}';
 const calls=[],progress=[];
 const answer=await generate(input,async request=>{
  calls.push(request);
  if(request.diagnostic.stage==='overview')return {text:'Проверить чтение.'};
  if(request.diagnostic.stage==='code')return {text:'SUMMARY_'+request.diagnostic.part+' READ_TEXT читает TEXT_DATA.'};
  assert(request.context.includes('SUMMARY_1'));assert(request.context.includes('SUMMARY_2'));
  assert(request.question.includes('120 строк'));assert(request.question.includes('локальными переменными'));assert(request.question.includes('ТОЧНЫМИ существующими именами'));assert(request.question.includes('// Тут обработка действия'));assert(request.question.includes('неподтверждённой логикой'));
  return {text:'```javascript\n'+valid+'\n```'};
 },(a,b)=>progress.push([a,b]));
 assert.equal(answer,valid);assert.equal(calls.length,4);assert(calls.find(c=>c.diagnostic.stage==='code'&&c.diagnostic.part===1).context.includes(input.chunks[0]));assert(calls.find(c=>c.diagnostic.stage==='code'&&c.diagnostic.part===2).context.endsWith('SOURCE_LAST'));assert.deepEqual(progress.at(-1),[4,4]);
 const max='function TEXT() {\n'+Array(118).fill('  // Смысловой блок.').join('\n')+'\n}';assert.equal(max.split('\n').length,120);assert.equal(validate(max),'');assert.match(validate(max.replace('\n}', '\n  // Ещё строка.\n}')),/120/);
 for(const code of ['', 'READ_TEXT();','function X() {','function X() {}\nfunction Y() {}','function X() { function Y() {} }','function X() { const f = () => {}; }','function X() { (]; }','function X() {}\nREAD_TEXT();'])assert(validate(code),code);
 assert.equal(validate('function X() {\n // function X() {\n const text = "} function X() {";\n}'),'');
 let repairs=0;
 const repairing=async request=>{
  if(request.diagnostic.stage==='overview')return {text:'План'};
  if(request.diagnostic.stage==='code')return {text:'Факты'};
  if(request.diagnostic.stage==='pseudocode')return {text:max.replace('\n}', '\n // extra\n}')};
  repairs++;assert.equal(request.diagnostic.stage,'pseudocode-repair');assert(request.context.includes('// extra'));assert(request.context.includes('Сводки всех частей'));assert(request.question.includes('Превышен предел'));return {text:valid};
 };
 assert.equal(await generate(input,repairing),valid);assert.equal(repairs,1);
 let stages=[];
 await assert.rejects(generate(input,async request=>{stages.push(request.diagnostic.stage);return {text:request.diagnostic.stage==='overview'?'План':request.diagnostic.stage==='code'?'Факты':'function X() {'};}),/Незавершённая функция/);assert.equal(stages.filter(s=>s==='pseudocode-repair').length,1);assert.equal(stages.filter(s=>s==='pseudocode').length,1);
 await assert.rejects(generate(input,async()=>({text:''})),/пустой обзор/);
 await assert.rejects(generate(input,async request=>{if(request.diagnostic.stage==='overview')return {text:'План'};throw Error('Ошибка сети');}),/Ошибка сети/);
 console.log('PASS module pseudocode: complete source pipeline, evidence prompts, one function, fences, 120-line limit, bounded repair and errors');
}finally{await server.close();}
