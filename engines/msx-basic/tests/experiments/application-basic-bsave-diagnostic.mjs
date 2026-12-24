import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

let wrote=false,error;
const output=runApplicationBasic('10 BSAVE "TEST.BIN",&HC300,&HC302',{writeFile(){wrote=true;return true;},reportError(info){error=info;}});
console.log(JSON.stringify({wrote,error,output}));
