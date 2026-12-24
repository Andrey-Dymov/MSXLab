// Count double-precision numeric tokens; never print program text or payloads.
import {readFile} from 'node:fs/promises';
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {parseTokenizedContainer} from '../../../src/experiments/application-basic/tokenized-container.mjs';

const report=JSON.parse(await readFile('docs/research/application-basic-corpus-latest.json','utf8'));
const lengths=new Map([[0x0b,2],[0x0c,2],[0x0d,2],[0x0e,2],[0x0f,1],[0x1c,2],[0x1d,4],[0x1f,8]]);
const seen=new Set(), results=[];
for (const item of report.results) {
  if(item.status!=='tokenized_binary' || seen.has(item.sha256)) continue;
  seen.add(item.sha256);
  try {
    const bytes=execFileSync('unzip',['-p',`context/programs-msx-basic/${item.archive}`,item.name],{maxBuffer:1048576});
    if(createHash('sha256').update(bytes).digest('hex')!==item.sha256) throw Error('SHA-256 mismatch');
    const parsed=parseTokenizedContainer(bytes); let count=0; const lines=[];
    for (const line of parsed.lines) {
      let quoted=false, comment=false, data=false, lineCount=0;
      for(let i=0;i<line.body.length;i++) {
        const c=line.body[i];
        if(comment)continue;
        if(c===0x22){quoted=!quoted;continue;}
        if(quoted)continue;
        if(c===0x3a){data=false;continue;}
        if(data)continue;
        if(c===0x8f){comment=true;continue;}
        if(c===0x84){data=true;continue;}
        if(c===0x1f) {count++;lineCount++;}
        if(lengths.has(c)) i+=lengths.get(c);
        else if(c===0xff) i++;
      }
      if(lineCount) lines.push({number:line.number,count:lineCount});
    }
    results.push({name:item.name,sha256:item.sha256,count,lines});
  } catch(error) {results.push({name:item.name,sha256:item.sha256,error:String(error.message)});}
}
console.log(JSON.stringify({unique:results.length,programsWithDouble:results.filter(x=>x.count>0).length,total:results.reduce((n,x)=>n+(x.count||0),0),results},null,2));
if(results.some(x=>x.error))process.exitCode=1;
