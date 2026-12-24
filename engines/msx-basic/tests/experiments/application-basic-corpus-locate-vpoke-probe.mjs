// Inspect a locally available program without reproducing its source or audio.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeBasicText} from '../../src/experiments/application-basic/runtime.mjs';
const py='import zipfile,sys\nwith zipfile.ZipFile(sys.argv[1]) as z: sys.stdout.buffer.write(z.read(sys.argv[2]))';
const raw=execFileSync('python3',['-c',py,'context/programs-msx-basic/plattysoft-msx.zip','MSX-develop/tests/locate_vs_vpoke.bas']);
const source=decodeBasicText(raw);assert.doesNotMatch(source,/\b(?:PLAY|BEEP|SOUND)\b/i);
const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};m.initialize();m.loadText(source);
let stop='';try{m.run({maxStatements:10000});}catch(e){stop=e.message;}
let matched=0;for(let row=0;row<21;row++)for(let col=0;col<31;col++)if(m.services.msxReadVideo('vpeek',0x1800+row*32+col+1)===49)matched++;
console.log(JSON.stringify({stop,errors,line:m.state.msxStatement?.line,expectedCells:21*31,matchedCells:matched}));
