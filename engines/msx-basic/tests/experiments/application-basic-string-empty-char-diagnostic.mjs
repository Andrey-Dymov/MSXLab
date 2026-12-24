import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const count of [4,0]){
 const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(STRING$(${count},"")):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({count,output:runApplicationBasic(source)}));
}
