import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.writeFile('LEVEL.DAT','A:FILE.TXT\r\nNEXT\r\n');
const source='10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1\n30 INPUT #1,A$:INPUT #1,B$\n40 PRINT LEN(A$);ASC(MID$(A$,2,1));LEN(B$):END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
