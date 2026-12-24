import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const value of [-32768,32767,-32769,32768]){
 const source=`10 ON ERROR GOTO 300\n20 READ A%\n30 PRINT -(A%=${value}):END\n100 DATA ${value}\n300 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({value,output:runApplicationBasic(source)}));
}
