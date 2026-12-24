import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const step of [32767.5,32768,-32768.5,-32769,0]) {
 const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=0 TO 0 STEP ${step}:N=N+1:IF N>=12 THEN 90\n30 NEXT I%\n40 PRINT "FINISHED";N;I%:END\n90 PRINT "LIMIT";N;I%:END\n100 PRINT "ERROR";ERR;ERL;N:END`;
 console.log(JSON.stringify({step,output:runApplicationBasic(source)}));
}
