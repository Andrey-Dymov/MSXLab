import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const count of [255.9,256.1]){
 const files=createBrowserFiles();files.writeFile('T.DAT','A'.repeat(255));
 const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 PRINT LEN(INPUT$(${count},#1)):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({count,output:runApplicationBasic(source,files)}));
}
