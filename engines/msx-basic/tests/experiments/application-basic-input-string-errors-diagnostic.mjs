import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const name of ['PAST_END','CLOSED','OUTPUT']){
 const files=createBrowserFiles();files.writeFile('T.DAT','A');
 const open=name==='PAST_END'?'OPEN "T.DAT" FOR INPUT AS #1':name==='OUTPUT'?'OPEN "OUT.DAT" FOR OUTPUT AS #1':'REM CLOSED';
 const count=name==='PAST_END'?2:1;
 const source=`10 ON ERROR GOTO 100\n20 ${open}\n30 A$=INPUT$(${count},#1):END\n100 PRINT ERR;ERL:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source,files)}));
}
