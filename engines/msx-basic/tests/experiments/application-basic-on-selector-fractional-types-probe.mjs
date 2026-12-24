import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const kind of ['GOTO','GOSUB']) for(const value of ['-1.9','-0.9','255.9','256.1','\"A\"']) {
 const tail=kind==='GOSUB'?'RETURN':'GOTO 70';
 const source=`10 ON ERROR GOTO 200\n20 ON ${value} ${kind} 100,110\n30 IF X=0 THEN X=3:GOTO 70\n70 PRINT "OK";X:END\n100 X=1:${tail}\n110 X=2:${tail}\n200 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({kind,value,output:runApplicationBasic(source)}));
}
