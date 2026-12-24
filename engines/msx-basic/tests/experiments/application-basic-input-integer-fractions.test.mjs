import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const [value,expected] of [
 ['32767.4',[1,255,0,0,0,0,0]],['32767.5',[1,255,0,0,0,0,0]],
 ['-32768.4',[1,0,1,1,0,0,0]],['-32768.5',[1,0,1,1,0,0,0]],
 ['-32769',[2,0,0,0,6,0,30]],['32768.5',[2,0,0,0,6,0,30]]
]) test(`INPUT# integer boundary ${value} matches PAL`,()=>{
 const files=createBrowserFiles({getItem(){throw Error('in-memory only');}});files.writeFile('T.DAT',value+'\r\n');
 const m=createMachine({...files,dialect:'msx'});m.initialize();m.state.MEM.fill(0,0xc100,0xc108);
 m.loadText('10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A%:POKE &HC101,(A% AND 255):POKE &HC102,-(A%<0):POKE &HC103,-(A%=-32768)\n40 POKE &HC100,1:END\n100 POKE &HC104,ERR:POKE &HC106,ERL:POKE &HC100,2:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc107)),expected);
});
