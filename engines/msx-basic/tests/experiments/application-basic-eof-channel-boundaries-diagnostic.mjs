import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const channel of [0,1,256]){
 const files=createBrowserFiles();files.writeFile('LINES.DAT','\r\nLAST');
 const source=`10 ON ERROR GOTO 100\n20 OPEN "LINES.DAT" FOR INPUT AS #1\n30 PRINT EOF(${channel}):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({channel,output:runApplicationBasic(source,files)}));
}
