// Actual archive RUN chain, synthetic virtual drive; no changes to originals.
import {execFileSync} from 'node:child_process';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeBasicText} from '../../src/experiments/application-basic/runtime.mjs';
const py=String.raw`import zipfile,sys
with zipfile.ZipFile(sys.argv[1]) as z: sys.stdout.buffer.write(z.read(sys.argv[2]))`;
const archive='context/programs-msx-basic/plattysoft-msx.zip';
const load=name=>decodeBasicText(execFileSync('python3',['-c',py,archive,'MSX-develop/tests/'+name]));
const loader=load('loader.bas'),second=load('second.bas'),readPaths=[],errors=[];
const m=createMachine({dialect:'msx',readFile(name){readPaths.push(name);return name.toUpperCase()==='SECOND.BAS'?second:null;},reportError(e){errors.push({code:e.code,line:e.line});}});
m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};
m.initialize();m.clearOutput();m.loadText(loader);try{m.run({maxStatements:1000});console.log(JSON.stringify({paths:readPaths,errors,output:m.getOutput()}));}catch(e){console.log(JSON.stringify({paths:readPaths,errors,exception:e.message}));}
