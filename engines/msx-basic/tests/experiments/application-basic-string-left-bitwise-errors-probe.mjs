import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const op of [' AND ',' OR ',' XOR ',' EQV ',' IMP ']) for(const left of ['CHR$(65)','STR$(12)']) for(const [name,right] of [['ONE','1'],['DIVZERO','1/0'],['SQR','SQR(-1)'],['ASC','ASC("")']]) {
 const source=`10 ON ERROR GOTO 100\n20 R=${left}${op}${right}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name:`${op}_${left}_${name}`,output:runApplicationBasic(source)}));
}
