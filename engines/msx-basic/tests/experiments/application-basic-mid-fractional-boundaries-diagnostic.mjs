import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const kind of ['START','LENGTH'])for(const n of [-0.1,0.9,255.9,256.1]){
 const expr=kind==='START'?`MID$("ABC",${n},1)`:`MID$("ABC",1,${n})`;
 const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(${expr}):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({kind,n,output:runApplicationBasic(source)}));
}
