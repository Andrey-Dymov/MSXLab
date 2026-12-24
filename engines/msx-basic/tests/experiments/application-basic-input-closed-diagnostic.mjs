import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const instruction of ['INPUT #1,A$','LINE INPUT #1,A$']){
 const source=`10 ON ERROR GOTO 100\n20 ${instruction}\n30 END\n100 PRINT ERR;ERL:END`;
 console.log(JSON.stringify({instruction,output:runApplicationBasic(source,createBrowserFiles())}));
}
