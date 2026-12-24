import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const channel of [-0.1,0.9,1.9]){
 const files=createBrowserFiles();files.writeFile('T.DAT','\r\nLAST');
 const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 PRINT ASC(INPUT$(1,#${channel})):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({channel,output:runApplicationBasic(source,files)}));
}
