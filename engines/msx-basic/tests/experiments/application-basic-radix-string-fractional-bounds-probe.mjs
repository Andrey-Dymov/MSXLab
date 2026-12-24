import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const fn of ['HEX$','OCT$','BIN$']) for(const value of ['-1.9','-0.5','32767.5','65535.9','65536','-32768.9','-32769']) {
 const source=`10 ON ERROR GOTO 100\n20 A$=${fn}(${value})\n30 PRINT "OK:";A$:END\n100 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({name:`${fn}_${value}`,output:runApplicationBasic(source)}));
}
