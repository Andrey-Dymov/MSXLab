// Probe original local DATA without changing or printing the original content.
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeBasicText} from '../../src/experiments/application-basic/runtime.mjs';
const py=String.raw`import zipfile,sys
with zipfile.ZipFile(sys.argv[1]) as z: sys.stdout.buffer.write(z.read(sys.argv[2]))`;
const bytes=execFileSync('python3',['-c',py,'context/programs-msx-basic/plattysoft-msx.zip','MSX-develop/ilogic/src/sprite_data.bas']);
const source=decodeBasicText(bytes), match=source.match(/^\s*30\s+DATA\s+([^\r\n]+)/im);
assert.ok(match,'DATA source line missing');const expected=match[1].split(',').map(x=>parseInt(x.trim(),16));assert.equal(expected.length,16);assert.ok(expected.every(x=>Number.isInteger(x)&&x>=0&&x<=255));
const m=createMachine({dialect:'msx'});m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};m.initialize();m.loadText('1 FOR I=0 TO 15:READ R$:POKE &HC100+I,VAL("&H"+R$):NEXT I:END\n'+source);m.run({maxStatements:1000});assert.deepEqual([...m.state.MEM.slice(0xc100,0xc110)],expected);assert.doesNotMatch(m.getOutput(),/ERROR/);console.log('16 DATA bytes matched the local source; original unchanged');
