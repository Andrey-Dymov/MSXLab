import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const fn of ['HEX$','OCT$','BIN$']) for(const [name,value] of [['VALID','12'],['DIVZERO','1/0'],['RANGE','65536']]) {
 const source=`10 ON ERROR GOTO 100\n20 A=1:R=A+${fn}(${value})\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name:`${fn}_${name}`,output:runApplicationBasic(source)}));
}
