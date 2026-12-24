import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const value of [-0.1,0.9,255.9,256.1]){
 const source=`10 ON ERROR GOTO 100\n20 PRINT ASC(STRING$(1,${value})):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({value,output:runApplicationBasic(source)}));
}
