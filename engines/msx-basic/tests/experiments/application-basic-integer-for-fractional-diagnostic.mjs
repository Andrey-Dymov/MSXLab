import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
const cases=[['POS','1.5','4.5','1.5'],['NEG','-1.5','-4.5','-1.5'],['END_FRAC','0','2.9','1'],['MAX','32766','32767','1'],['MIN','-32767','-32768','-1'],['REVERSED','3.9','2.1','1']];
for(const [name,start,end,step] of cases){
 const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=${start} TO ${end} STEP ${step}:N=N+1:IF N>10 THEN 90\n30 NEXT I%\n40 PRINT N;I%:END\n90 PRINT "LIMIT";N:END\n100 PRINT "ERROR";ERR;ERL;N:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
