import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const code of [-1,0,255,256]){
 const source=`10 ON ERROR GOTO 100\n20 PRINT ASC(STRING$(1,${code})):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({code,output:runApplicationBasic(source)}));
}
