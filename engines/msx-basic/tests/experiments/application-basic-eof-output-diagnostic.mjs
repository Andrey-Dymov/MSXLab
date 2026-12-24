import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const source='10 ON ERROR GOTO 100\n20 OPEN "OUT.DAT" FOR OUTPUT AS #1\n30 A=EOF(1):PRINT A:END\n100 PRINT ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,createBrowserFiles())}));
