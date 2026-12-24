import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
const files=createBrowserFiles();files.writeFile('T.DAT','\r\nLAST');
const source=['10 ON ERROR GOTO 100','20 OPEN "T.DAT" FOR INPUT AS #1','30 LINE INPUT #1,A$:PRINT LEN(A$);EOF(1)','40 LINE INPUT #1,B$:PRINT LEN(B$);EOF(1)','50 LINE INPUT #1,C$:PRINT "unexpected":END','100 PRINT ERR;ERL:END'].join('\n');
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
