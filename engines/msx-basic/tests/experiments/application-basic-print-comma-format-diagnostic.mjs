import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();
const source='10 OPEN "ROW.DAT" FOR OUTPUT AS #1:PRINT #1,1,2:CLOSE #1\n20 OPEN "ROW.DAT" FOR INPUT AS #1:LINE INPUT #1,A$\n30 PRINT LEN(A$);EOF(1):END';
const output=runApplicationBasic(source,files);console.log(JSON.stringify({output,file:files.readFile('ROW.DAT')}));
