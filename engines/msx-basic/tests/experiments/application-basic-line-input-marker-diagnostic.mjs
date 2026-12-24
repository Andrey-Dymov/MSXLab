import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const [name,bytes] of [['FIRST',[26,65]],['MIDDLE',[65,66,26,67,68]]]){
 const files=createBrowserFiles();files.importFile('T.DAT',Uint8Array.from(bytes));
 const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 LINE INPUT #1,A$:PRINT LEN(A$);EOF(1)\n40 LINE INPUT #1,B$:PRINT LEN(B$):END\n100 PRINT ERR;ERL:END';
 console.log(JSON.stringify({name,output:runApplicationBasic(source,files)}));
}
