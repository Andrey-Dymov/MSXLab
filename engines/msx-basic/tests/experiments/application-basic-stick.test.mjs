import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('STICK reads all nine direction values via the host',()=>{
 for(let direction=0;direction<=8;direction++){
  const m=createMachine({dialect:'msx',readStick:index=>index===0?direction:0});m.initialize();m.loadText('10 POKE &HC100,STICK(0):END');m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],direction);
 }
});
test('ON STICK GOTO takes the selected direction and absent controllers are neutral',()=>{
 const m=createMachine({dialect:'msx',readStick:index=>index===0?3:0});m.initialize();m.loadText(`10 S=STICK(1):IF S<>0 THEN 100
20 ON STICK(0) GOTO 40,50,60
30 END
40 POKE &HC100,1:END
50 POKE &HC100,2:END
60 POKE &HC100,3:END
100 POKE &HC100,9:END`);m.run({maxStatements:1000});assert.equal(m.state.MEM[0xc100],3);
});
test('out of range controller raises illegal function call',()=>{
 for(const input of [-1,3]) { const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});m.initialize();m.loadText(`10 A=STICK(${input}):END`);m.run({maxStatements:100});assert.equal(errors.at(-1)?.code,'FC'); }
});
