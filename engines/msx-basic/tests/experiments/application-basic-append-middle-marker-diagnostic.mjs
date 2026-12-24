import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.importFile('T.DAT',Uint8Array.of(65,26,67));
const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR APPEND AS #1:PRINT #1,"B";:CLOSE #1\n30 OPEN "T.DAT" FOR INPUT AS #1:A$=INPUT$(1,#1):PRINT ASC(A$);EOF(1)\n40 B$=INPUT$(1,#1):PRINT ASC(B$);EOF(1):END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files),bytes:[...files.exportFile('T.DAT')]}));
