import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();
const source='10 ON ERROR GOTO 100\n20 OPEN "ROW.DAT" FOR OUTPUT AS #1\n30 FOR I=1 TO 3:PRINT #1,I;:NEXT I:PRINT #1,"":CLOSE #1\n40 OPEN "ROW.DAT" FOR INPUT AS #1:INPUT #1,A,B,C\n50 PRINT A;B;C;EOF(1):END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files),file:files.readFile('ROW.DAT')}));
