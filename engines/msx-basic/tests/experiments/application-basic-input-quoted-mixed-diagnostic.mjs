import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.writeFile('LEVEL.DAT','"A,B",17\r\n"",23\r\n');
const source='10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1\n30 INPUT #1,A$,A:INPUT #1,B$,B\n40 PRINT LEN(A$);A;LEN(B$);B;EOF(1):END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
