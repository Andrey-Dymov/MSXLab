import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.importFile('T.DAT',Uint8Array.of(65,26,66));
const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 A$=INPUT$(1,#1):PRINT ASC(A$);EOF(1)\n40 B$=INPUT$(1,#1):PRINT ASC(B$):END\n100 PRINT ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
