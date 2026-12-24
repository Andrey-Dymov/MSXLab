import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const literal of ['&HFFFF','&H10000','&HG','&H','&H1G','-&H17','&B1111111111111111','&B10000000000000000','&B2','&B','&B102','-&B10']){
 const files=createBrowserFiles();files.writeFile('T.DAT',literal+'\r\n');
 const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A:PRINT A;EOF(1):END\n100 PRINT "ERROR";ERR;ERL:END';
 console.log(JSON.stringify({literal,output:runApplicationBasic(source,files)}));
}
