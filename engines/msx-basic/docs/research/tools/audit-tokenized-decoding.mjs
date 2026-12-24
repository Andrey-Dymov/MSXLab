// Read-only corpus structural audit. Does not output program contents.
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {decodeTokenizedProgram} from '../../../src/experiments/application-basic/tokenized-program.mjs';
const report=JSON.parse(await readFile('docs/research/application-basic-corpus-latest.json','utf8'));
const seen=new Set(), results=[];
for(const item of report.results) {
 if(item.status!=='tokenized_binary' || seen.has(item.sha256))continue;
 seen.add(item.sha256);
 try {
  const bytes=execFileSync('unzip',['-p',`context/programs-msx-basic/${item.archive}`,item.name],{maxBuffer:1048576});
  if(createHash('sha256').update(bytes).digest('hex')!==item.sha256)throw Error('SHA-256 mismatch');
  const result=decodeTokenizedProgram(bytes);
  results.push({sha256:item.sha256,name:item.name,status:'decoded',lines:result.lines.length,warnings:result.warnings.length});
 } catch(error) { results.push({sha256:item.sha256,name:item.name,status:'rejected',error:String(error.message)}); }
}
console.log(JSON.stringify({unique:results.length,decoded:results.filter(x=>x.status==='decoded').length,results},null,2));
if(results.some(x=>x.status!=='decoded'))process.exitCode=1;
