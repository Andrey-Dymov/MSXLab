import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const literal of ['&O177777','&O200000','&O8','&O','-&O17','+&O17']){
 const source=`10 ON ERROR GOTO 300\n20 READ A:PRINT A:END\n100 DATA ${literal}\n300 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({literal,output:runApplicationBasic(source)}));
}
