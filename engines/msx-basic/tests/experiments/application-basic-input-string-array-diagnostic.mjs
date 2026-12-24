import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.writeFile('LEVEL.DAT','LEVEL ONE\r\nLEVEL TWO\r\n');
const source='10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1:DIM LN$(9):CL=0\n30 IF EOF(1) GOTO 60\n40 INPUT #1,LN$(CL):CL=CL+1\n50 IF CL<10 GOTO 30\n60 PRINT CL;LEN(LN$(0));LEN(LN$(1)):END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
