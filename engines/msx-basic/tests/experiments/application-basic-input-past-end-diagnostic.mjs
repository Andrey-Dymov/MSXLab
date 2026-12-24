import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.writeFile('T.DAT','10,20\r\n');
const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A,B:PRINT A;B;EOF(1)\n40 INPUT #1,C:END\n100 PRINT ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
