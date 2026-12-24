// Isolated diagnostics for the UNKNOWN results of the downloaded BASIC corpus.
// This prints only line numbers, command categories and error codes, never source text.
import { execFileSync } from 'node:child_process';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
import { decodeBasicText } from '../../src/experiments/application-basic/runtime.mjs';

const samples = [
  ['MOD in assignment', '10 A=5 MOD 4'],
  ['single precision suffix', '10 A!=30'],
  ['nested IF ELSE', '10 I=0:IF I=2 THEN S=0 ELSE IF I=3 THEN S=4 ELSE S=I*2'],
  ['PUT SPRITE and MOD', '10 S=1:PUT SPRITE 0,(0,S MOD 187),1,(S\\2) MOD 12'],
  ['PUT SPRITE constants', '10 PUT SPRITE 0,(0,1),1,0'],
  ['integer division', '10 A=5\\2'],
];
for (const [label,source] of samples) {
 let result=null, stage='load';
 const m=createMachine({dialect:'msx', reportError(info){result ??= {stage,code:info.code,line:info.line};},writeChar(){},readChar(){throw Error('input');},pollEvents(){return [];}});
 m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};
 try {m.initialize(); m.loadText(source);stage='run';if(!result)m.run({maxStatements:100});console.log(JSON.stringify({case:label,result:result ?? 'finished'}));}
 catch(e) {console.log(JSON.stringify({case:label,result:result ?? {stage,exception:String(e.message)}}));}
}
const py=String.raw`import zipfile,sys
with zipfile.ZipFile(sys.argv[1]) as z: sys.stdout.buffer.write(z.read('MSX-develop/MSX-BASIC-Contest/src/islwar.bas'))`;
const bytes=execFileSync('python3',['-c',py,'context/programs-msx-basic/plattysoft-msx.zip']);
const lines=decodeBasicText(bytes).split(/\r\n|\n|\r/);let error=null, current=null;
const m=createMachine({dialect:'msx',reportError(info){error ??= {code:info.code,line:current};},writeChar(){}});m.initialize();
for(const line of lines){current=Number(line.match(/^\s*(\d+)/)?.[1])||null;try{m.loadText(line);}catch(e){error ??= {line:current,exception:String(e.message)};}if(error)break;}
console.log(JSON.stringify({case:'islwar load',result:error ?? 'finished'}));
