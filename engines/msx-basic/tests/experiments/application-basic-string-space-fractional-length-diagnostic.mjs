import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const fn of ['STRING$','SPACE$'])for(const count of [-0.1,0.9,255.9,256.1]){
 const expr=fn==='STRING$'?`STRING$(${count},65)`:`SPACE$(${count})`;
 const source=`10 ON ERROR GOTO 100\n20 PRINT LEN(${expr}):END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({fn,count,output:runApplicationBasic(source)}));
}
