import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,body] of [['NO_FOR','NEXT'],['WRONG_NAME','FOR I=1 TO 1:NEXT J'],['PARTIAL_FIRST','FOR I=1 TO 1:NEXT I,J'],['PARTIAL_OUTER','FOR J=1 TO 1:FOR I=1 TO 1:NEXT I,K'],['OUTER_SKIP','FOR I=1 TO 1:FOR J=1 TO 1:NEXT I,J']]) {
 const source=`10 ON ERROR GOTO 100\n20 ${body}\n30 PRINT "OK";I;J:END\n100 PRINT "ERROR";ERR;ERL;I;J:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
