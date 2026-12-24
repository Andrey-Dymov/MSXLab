import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.writeFile('LEVEL.DAT',' 10             20             30 \n 20 \nABC            20            20\n 162 \n\x1a');
const source='10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1\n30 INPUT #1,A:INPUT #1,B:INPUT #1,C:INPUT #1,D:INPUT #1,E\n40 PRINT A;B;C;D;E:END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
