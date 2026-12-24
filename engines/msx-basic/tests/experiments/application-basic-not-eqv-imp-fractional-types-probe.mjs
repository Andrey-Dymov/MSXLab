import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const op of ['NOT','EQV','IMP']) for(const [name,value] of [['POS','1.9'],['NEG','-1.9'],['MAXFRAC','32767.5'],['MINFRAC','-32768.5'],['OVER','32768'],['STRING','"A"']]) {
 const expr=op==='NOT'?`NOT ${value}`:`${value} ${op} 1`;
 const source=`10 ON ERROR GOTO 100\n20 R=${expr}\n30 PRINT "OK";R:END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name:`${op}_${name}`,output:runApplicationBasic(source)}));
}
