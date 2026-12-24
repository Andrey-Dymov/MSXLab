import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,expr] of [['STR_DIVZERO','STR$(1/0)'],['CHR_RANGE','CHR$(256)'],['SPACE_RANGE','SPACE$(-1)'],['LEFT_RANGE','LEFT$("A",-1)'],['STRING_RANGE','STRING$(256,65)']]) {
 const source=`10 ON ERROR GOTO 100\n20 A=1:R=A+${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
