import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,input] of [['EMPTY','10,,30\r\n'],['TRAIL','10,\r\n'],['BLANK','10  \r\n']]){
 const files=createBrowserFiles();files.writeFile('T.DAT',input);
 const read=name==='BLANK'?'30 INPUT #1,A:PRINT A;EOF(1)':'30 INPUT #1,A,B:PRINT A;B;EOF(1)';
 const source=['10 ON ERROR GOTO 100','20 OPEN "T.DAT" FOR INPUT AS #1',read,'40 END','100 PRINT "ERROR";ERR;ERL:END'].join('\n');
 console.log(JSON.stringify({name,output:runApplicationBasic(source,files)}));
}
