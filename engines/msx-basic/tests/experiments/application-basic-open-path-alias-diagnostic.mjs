import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const second of ['A:LEVEL.DAT','level.dat']){
 const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10,20\r\n');
 const source=`10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1:OPEN "${second}" FOR INPUT AS #2\n30 PRINT "OK":END\n100 PRINT ERR;ERL:END`;
 console.log(JSON.stringify({second,output:runApplicationBasic(source,files)}));
}
