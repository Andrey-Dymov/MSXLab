// Inspect a previously untested tokenized file; do not copy source to reports.
import {execFileSync} from 'node:child_process';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const archive=new URL('../../context/programs-msx-basic/plattysoft-msx.zip',import.meta.url).pathname;
for(const name of ['MSX-develop/tests/file.bas','MSX-develop/oldies/NEWSOFT.BAS','MSX-develop/oldies/LOGIC3.BAS']) {
 const bytes=execFileSync('unzip',['-p',archive,name]); const result=decodeTokenizedProgram(bytes);
 console.log(JSON.stringify({name,lines:result.lines.filter(x=>name.endsWith('file.bas')? x.number<=80 : x.number<=40).map(({number,text})=>({number,text}))}));
}
