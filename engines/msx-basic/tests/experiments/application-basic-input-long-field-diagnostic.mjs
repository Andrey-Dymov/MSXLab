import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const length of [240,255]){
 const files=createBrowserFiles();files.writeFile('T.DAT','A'.repeat(length)+'\r\n');
 const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A$:PRINT LEN(A$);EOF(1):END\n100 PRINT "ERROR";ERR;ERL:END';
 console.log(JSON.stringify({length,output:runApplicationBasic(source,files)}));
}
