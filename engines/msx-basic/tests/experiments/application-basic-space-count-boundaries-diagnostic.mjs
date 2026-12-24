import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const count of [-1,0,1,256]){
 const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(SPACE$(${count})):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({count,output:runApplicationBasic(source)}));
}
