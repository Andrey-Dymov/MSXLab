import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const index of [0,2,3,-1,1.9,-0.5,2.9,3.1]){
 const source=`10 ON ERROR GOTO 100:DIM A%(2)\n20 A%(${index})=17\n30 PRINT A%(${index}):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({index,output:runApplicationBasic(source)}));
}
