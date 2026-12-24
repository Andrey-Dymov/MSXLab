import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const value of [-32769,-32768,-32767.5,-1.9,-1.5,-0.5,0.5,1.5,1.9,32766.5,32767,32767.5,32768]){
 const source=`10 ON ERROR GOTO 100\n20 A%=${value}\n30 PRINT A%:END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({value,output:runApplicationBasic(source)}));
}
