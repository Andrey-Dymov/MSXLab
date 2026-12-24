// Inspect only raw token payloads: never emit program text or execute it.
// This deliberately does not convert 0x1f numbers to JavaScript Number or
// claim that the application interpreter supports double precision.
import {execFileSync} from 'node:child_process';
import {createHash} from 'node:crypto';
import {parseTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container.mjs';
const bytes=execFileSync('unzip',['-p','context/programs-msx-basic/plattysoft-msx.zip','MSX-develop/oldies/FIRBAL.BAS'],{maxBuffer:1048576});
const input=parseTokenizedContainer(bytes), sizes=new Map([[0x0b,2],[0x0c,2],[0x0d,2],[0x0e,2],[0x0f,1],[0x1c,2],[0x1d,4],[0x1f,8]]), doubles=[];
for(const line of input.lines) {
 let quoted=false,literal=null;
 for(let i=0;i<line.body.length;i++) {
  const b=line.body[i];
  if(literal==='rem')continue;
  if(b===34){quoted=!quoted;continue;}
  if(quoted)continue;
  if(b===58){literal=null;continue;}
  if(literal==='data'||literal==='call')continue;
  if(b===0x8f){literal='rem';continue;}
  if(b===0x84){literal='data';continue;}
  if(b===0xca){literal='call';continue;}
  const n=sizes.get(b);
  if(n!==undefined) {
   if(i+n>=line.body.length)throw Error(`Truncated numeric token at line ${line.number}, offset ${i}`);
   if(b===0x1f)doubles.push({line:line.number,offset:i,payload:Array.from(line.body.slice(i+1,i+9))});
   i+=n;
  } else if(b===0xff) { if(++i>=line.body.length)throw Error('Truncated extended token'); }
 }
}
console.log(JSON.stringify({sha256:createHash('sha256').update(bytes).digest('hex'),count:doubles.length,doubles}));
