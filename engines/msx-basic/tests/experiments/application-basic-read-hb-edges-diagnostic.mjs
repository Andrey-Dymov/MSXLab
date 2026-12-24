import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const literal of ['&HFFFF','&H10000','&HG','&H','&H1G','-&H17','&B1111111111111111','&B10000000000000000','&B2','&B','&B102','-&B10']){
 const source=`10 ON ERROR GOTO 300\n20 READ A:PRINT A:END\n100 DATA ${literal}\n300 PRINT "ERROR";ERR;ERL:END`;
 console.log(JSON.stringify({literal,output:runApplicationBasic(source)}));
}
