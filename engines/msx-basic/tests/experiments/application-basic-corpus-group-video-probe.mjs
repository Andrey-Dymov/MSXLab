// Local programs and synthetic input; source is never printed. Audio is blocked.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeBasicText} from '../../src/experiments/application-basic/runtime.mjs';
const py='import zipfile,sys\nwith zipfile.ZipFile(sys.argv[1]) as z: sys.stdout.buffer.write(z.read(sys.argv[2]))';
function source(path) {const text=decodeBasicText(execFileSync('python3',['-c',py,'context/programs-msx-basic/plattysoft-msx.zip',path]));assert.doesNotMatch(text,/\b(?:PLAY|BEEP|SOUND)\b/i);return text;}
function variable(m,c){const p=m.services.expr_variable_by_name?.(c.charCodeAt(0),0,false)||m.services.expr_variable_by_name?.(c.charCodeAt(0)|128,0,false);return p?new DataView(m.state.MEM.buffer,m.state.MEM.byteOffset,m.state.MEM.byteLength).getFloat64(p,true):null;}
const ship=source('MSX-develop/examples/sprite_hw_sw_ship.bas');
for(const pressed of [false,true]) {
 let reads=0,events=0;const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e),readStick(i){reads++;return pressed&&i===0&&reads<=10?3:0;},videoChanged(){events++;}});
 m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};m.initialize();m.loadText(ship);let stop='';try{m.run({maxStatements:10000});}catch(e){stop=e.message;}
 console.log(JSON.stringify({name:'sprite_hw_sw_ship',pressed,stop,errors,line:m.state.msxStatement?.line,stickReads:reads,videoEvents:events,x:variable(m,'X'),y:variable(m,'Y')}));
}
const font=source('MSX-develop/raftoid/raftoid_font.bas'),expected=[...font.matchAll(/^\s*\d+\s+DATA\s+([^\r\n]+)/gim)].flatMap(x=>x[1].split(',').map(s=>parseInt(s.trim(),16))).slice(0,296);assert.equal(expected.length,296);
const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};m.initialize();m.loadText(font);let stop='';try{m.run({maxStatements:10000});}catch(e){stop=e.message;}
let patternMatch=0,colorMatch=0;for(let i=0;i<296;i++){if(m.services.msxReadVideo('vpeek',i)===expected[i])patternMatch++;if(m.services.msxReadVideo('vpeek',0x2000+i)===0x21)colorMatch++;}
console.log(JSON.stringify({name:'raftoid_font',stop,errors,line:m.state.msxStatement?.line,expectedBytes:296,patternMatch,colorMatch}));
