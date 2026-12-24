import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,setup,expr] of [['NUM_VAR_STRING_VAR','A=1:B$="X"','A+B$'],['NUM_ARRAY_STRING_VAR','DIM A(1):A(0)=1:B$="X"','A(0)+B$'],['NUM_VAR_STRING_ARRAY','DIM B$(1):A=1:B$(0)="X"','A+B$(0)'],['NUM_CHR','A=1','A+CHR$(65)'],['STRING_NUM_VAR','A=1:B$="X"','B$+A'],['STRING_ARRAY_NUM','DIM B$(1):A=1:B$(0)="X"','B$(0)+A'],['CHR_NUM','A=1','CHR$(65)+A']]) {
 const source=`10 ON ERROR GOTO 100\n15 ${setup}\n20 R=${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
