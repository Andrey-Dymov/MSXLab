import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const [name,input] of [['QUOTED','"HELLO"\r\n'],['QUOTEND','"HELLO"'],['QUOTPAD','"HELLO"  \r\n']]){
 const files=createBrowserFiles();files.writeFile('T.DAT',input);
 const source='10 OPEN "T.DAT" FOR INPUT AS #1\n20 INPUT #1,A$:PRINT LEN(A$);EOF(1):END';
 console.log(JSON.stringify({name,output:runApplicationBasic(source,files)}));
}
