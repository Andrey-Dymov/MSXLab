import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const start of [0,1,255,256]){
 const source=`10 ON ERROR GOTO 100\n20 PRINT INSTR(${start},"BANANA","AN"):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({start,output:runApplicationBasic(source)}));
}
