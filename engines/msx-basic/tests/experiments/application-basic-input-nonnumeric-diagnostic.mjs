import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.writeFile('T.DAT','10,ABC,30\r\n');
const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A:PRINT A\n40 INPUT #1,B:PRINT B\n50 END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
