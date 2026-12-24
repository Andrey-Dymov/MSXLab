import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const op of ['EQV','IMP']) for(const [name,left,right] of [['POS','1','1.9'],['NEG','1','-1.9'],['MAXFRAC','1','32767.5'],['MINFRAC','1','-32768.5'],['MAX','1','32767'],['MIN','1','-32768'],['OVER','1','32768'],['UNDER','1','-32769'],['STRING_LEFT','"A"','1'],['STRING_RIGHT','1','"A"']]) {
 const source=`10 ON ERROR GOTO 100\n20 R=${left} ${op} ${right}\n30 PRINT "OK";R:END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name:`${op}_${name}`,output:runApplicationBasic(source)}));
}
