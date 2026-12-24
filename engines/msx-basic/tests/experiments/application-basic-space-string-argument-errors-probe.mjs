import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,expr] of [['SPACE_TYPE','SPACE$("A")'],['SPACE_DIV','SPACE$(1/0)'],['STRING_FIRST_TYPE','STRING$("A",1/0)'],['STRING_FIRST_RANGE','STRING$(256,1/0)'],['STRING_SECOND_DIV','STRING$(1,1/0)'],['STRING_SECOND_CHR','STRING$(1,CHR$(256))'],['STRING_ZERO_EMPTY','STRING$(0,"")'],['STRING_ZERO_CHR','STRING$(0,CHR$(256))']]) {
 const source=`10 ON ERROR GOTO 100\n20 A$=${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
