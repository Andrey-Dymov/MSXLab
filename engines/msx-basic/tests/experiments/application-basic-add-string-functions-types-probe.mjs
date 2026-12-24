import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,expr] of [['STR','STR$(12)'],['LEFT','LEFT$("ABC",1)'],['RIGHT','RIGHT$("ABC",1)'],['MID','MID$("ABC",2,1)'],['SPACE','SPACE$(1)'],['STRING','STRING$(1,65)'],['INKEY','INKEY$']]) {
 const source=`10 ON ERROR GOTO 100\n20 R=1+${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
