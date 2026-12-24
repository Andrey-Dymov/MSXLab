import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();
const source='10 ON ERROR GOTO 100\n20 OPEN "ROW.DAT" FOR OUTPUT AS #1\n30 PRINT #1,"ALICE":PRINT #1,17:PRINT #1,"BOB":PRINT #1,23:CLOSE #1\n40 OPEN "ROW.DAT" FOR INPUT AS #1:DIM A$(1),A(1):FOR I=0 TO 1:INPUT #1,A$(I):INPUT #1,A(I):NEXT I\n50 PRINT LEN(A$(0));A(0);LEN(A$(1));A(1):END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
