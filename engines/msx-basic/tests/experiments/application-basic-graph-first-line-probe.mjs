// Minimal synthetic subdivisions of the first BASIC line; no archive is copied.
import {execFileSync} from 'node:child_process';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
const archive=new URL('../../context/programs-msx-basic/plattysoft-msx.zip',import.meta.url).pathname;
for(const name of ['GRAPH.BAS','LOGICG.BAS']) {
 const bytes=execFileSync('unzip',['-p',archive,`MSX-develop/oldies/${name}`]);
 try { const line=decodeTokenizedProgram(bytes).lines[0];console.log(JSON.stringify({name,line:line.number,decoded:line.text})); }
 catch(error){console.log(JSON.stringify({name,decodeError:error.message}));}
}
for(const [name,source] of [
 ['COLOR', '10 COLOR 15,1,4:END'],
 ['SCREEN', '10 SCREEN 2:END'],
 ['GRP', '10 OPEN "GRP:"AS #1:END'],
 ['COLON', '10 A=1::A=2:END'],
 ['SCOLOR', '10 _SCOLOR(15,1):END'],
 ['CALL_SCOLOR', '10 CALL SCOLOR(15,1):END'],
 ['COMBINED', '10 COLOR 15,1,4:SCREEN 2:OPEN "GRP:"AS #1::_SCOLOR(15,1):END'],
]) {
 const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});
 for(const token of [0xcc,0xe9,0xea])m.services.MSX_STATEMENTS[token]=()=>{throw Error('audio blocked');};
 try{m.initialize();m.loadText(source);m.run({maxStatements:1000});console.log(JSON.stringify({name,errors,output:m.getOutput()}));}catch(e){console.log(JSON.stringify({name,exception:e.message,errors}));}
}
