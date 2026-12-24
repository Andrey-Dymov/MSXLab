import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,expr] of [['LEFT_FIRST','LEFT$(1,1/0)'],['RIGHT_FIRST','RIGHT$(1,1/0)'],['MID_FIRST','MID$(1,1/0,1/0)'],['LEFT_SECOND','LEFT$("A",1/0)'],['RIGHT_SECOND','RIGHT$("A",1/0)'],['MID_SECOND','MID$("A",1/0,1/0)'],['MID_THIRD','MID$("A",1,1/0)'],['LEFT_TYPE','LEFT$("A","B")'],['MID_TYPE','MID$("A",1,"B")']]) {
 const source=`10 ON ERROR GOTO 100\n20 A$=${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
