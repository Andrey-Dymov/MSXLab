import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [start,end,step] of [[-2,2,0.9],[2,-2,-0.9]]) {
 const source=`10 N=0:FOR I%=${start} TO ${end} STEP ${step}:N=N+1:PRINT I%;:IF N>=12 THEN 90\n20 NEXT I%\n30 PRINT "FINISHED";N;I%:END\n90 PRINT "LIMIT";N;I%:END`;
 console.log(JSON.stringify({start,output:runApplicationBasic(source)}));
}
