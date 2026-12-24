import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

let error;
const output=runApplicationBasic('10 MOTOR ON',{reportError(info){error=info;}});
console.log(JSON.stringify({error,output}));
