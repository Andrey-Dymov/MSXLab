import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

for (const command of ['LFILES','SET']) {
  let error;const printed=[];
  const output=runApplicationBasic(`10 ${command}`,{writePrinter(byte){printed.push(byte);},reportError(info){error=info;}});
  console.log(JSON.stringify({command,error,printed,output}));
}
