import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const op of [' AND ',' OR ',' XOR ',' EQV ',' IMP ']) for(const [name,expr] of [['CHR_OK','CHR$(65)'],['CHR_RANGE','CHR$(256)'],['STR_OK','STR$(12)'],['STR_DIVZERO','STR$(1/0)']]) {
 const source=`10 ON ERROR GOTO 100\n20 A=1:R=A${op}${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name:`${op}_${name}`,output:runApplicationBasic(source)}));
}
