import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const op of ['AND','OR','XOR']) for(const [name,left,right] of [['POS','1.9','3'],['NEG','-1.9','3'],['MAXFRAC','32767.5','1'],['MINFRAC','-32768.5','1'],['OVER','32768','1'],['STRING_LEFT','"A"','1'],['STRING_RIGHT','1','"A"']]) {
 const source=`10 ON ERROR GOTO 100\n20 R=${left} ${op} ${right}\n30 PRINT "OK";R:END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name:`${op}_${name}`,output:runApplicationBasic(source)}));
}
