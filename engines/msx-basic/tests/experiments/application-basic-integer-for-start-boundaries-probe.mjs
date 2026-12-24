import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,start,end,step] of [['MAXFRAC',32767.5,32767,1],['OVER',32768,32767,1],['MINFRAC',-32768.5,-32768,-1],['UNDER',-32769,-32768,-1]]) {
 const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=${start} TO ${end} STEP ${step}:N=N+1:IF N>=12 THEN 90\n30 NEXT I%\n40 PRINT "FINISHED";N;I%:END\n90 PRINT "LIMIT";N;I%:END\n100 PRINT "ERROR";ERR;ERL;N:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
