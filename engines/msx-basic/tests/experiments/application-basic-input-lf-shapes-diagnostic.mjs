import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const [name,input] of [['LFS','10 \n20\n'],['LF','10\n20\n'],['CRLFS','10 \r\n20\r\n'],['CR','10\r20\r']]){
 const files=createBrowserFiles();files.writeFile('T.DAT',input);
 const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A:PRINT A\n40 INPUT #1,B:PRINT B\n50 INPUT #1,C:PRINT C:END\n100 PRINT "ERROR";ERR;ERL:END';
 console.log(JSON.stringify({name,output:runApplicationBasic(source,files)}));
}
