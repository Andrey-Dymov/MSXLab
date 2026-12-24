import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const fn of ['LEFT$','RIGHT$'])for(const count of [-1,255,256]){
 const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(${fn}("ABC",${count})):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({fn,count,output:runApplicationBasic(source)}));
}
