import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const target of [150,250]){
 const source=`10 ON ERROR GOTO 300\n20 RESTORE ${target}:READ A:PRINT A\n30 END\n100 DATA 11\n200 DATA 22\n300 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({target,output:runApplicationBasic(source)}));
}
