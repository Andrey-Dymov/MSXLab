import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const text of ['&O17','&o17','&17','&O8','&O177']){
 const source=`10 ON ERROR GOTO 100\n20 PRINT VAL("${text}"):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({text,output:runApplicationBasic(source)}));
}
