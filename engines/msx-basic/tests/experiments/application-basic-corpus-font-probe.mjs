// Probe local program without copying its source or playing any audio.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeBasicText} from '../../src/experiments/application-basic/runtime.mjs';
const py='import zipfile,sys\nwith zipfile.ZipFile(sys.argv[1]) as z: sys.stdout.buffer.write(z.read(sys.argv[2]))';
const raw=execFileSync('python3',['-c',py,'context/programs-msx-basic/modern-msx-basic.zip','Modern-MSX-BASIC-Game-Dev-main/examples/src/font.bas']);
const source=decodeBasicText(raw);assert.doesNotMatch(source,/\b(?:PLAY|BEEP|SOUND)\b/i);
const expected=[...source.matchAll(/^\s*\d+\s+DATA\s+([^\r\n]+)/gim)].flatMap(x=>x[1].split(',').map(s=>parseInt(s.trim(),16)));
assert.equal(expected.length,208);const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});
m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};m.initialize();m.loadText(source);
let stop='';try{m.run({maxStatements:5000});}catch(e){stop=e.message;}
const actual=expected.map((_,i)=>m.services.msxReadVideo('vpeek',65*8+i));let matched=0;for(let i=0;i<actual.length;i++)if(actual[i]===expected[i])matched++;
console.log(JSON.stringify({stop,errors,line:m.state.msxStatement?.line,expectedBytes:expected.length,matchedBytes:matched,allMatch:matched===expected.length}));
