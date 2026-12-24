import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const value of [32767.5,32768,-32768.5,-32769,1.5,-1.5]){
 const source=`10 ON ERROR GOTO 100:DIM A%(2)\n20 A%(1)=${value}\n30 PRINT A%(1):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({value,output:runApplicationBasic(source)}));
}
