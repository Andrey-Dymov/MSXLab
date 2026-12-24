import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [start,step] of [[2,0.9],[-2,-0.9]]) {
 const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=${start} TO ${start} STEP ${step}:N=N+1:IF N>5 THEN 90\n30 NEXT I%\n40 PRINT "FINISHED";N;I%:END\n90 PRINT "LIMIT";N;I%:END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({start,output:runApplicationBasic(source)}));
}
