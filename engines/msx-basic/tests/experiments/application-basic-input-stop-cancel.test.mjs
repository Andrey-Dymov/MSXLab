import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

function setup(source){const keys=[],events=[];const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});machine.initialize();machine.loadText(source);machine.prepareRun();return {machine,keys,events};}

test('RETURN line from nested STOP input abandons the original input',()=>{
  const {machine,keys,events}=setup('10 ON STOP GOSUB 100:STOP ON\n20 A$=INPUT$(1):POKE &HC101,ASC(A$):END\n100 B$=INPUT$(1):POKE &HC100,ASC(B$):RETURN 200\n200 POKE &HC102,42:END');
  assert.equal(machine.runSlice(100),false);events.push({kind:'stop'});assert.equal(machine.runSlice(100),false);
  keys.push('B');assert.equal(machine.runSlice(100),true);
  assert.equal(machine.hasPendingStatement(),false);assert.deepEqual([...machine.state.MEM.slice(0xc100,0xc103)],[66,0,42]);
});

test('RUN from nested STOP input cancels old input and starts a new one',()=>{
  const {machine,keys,events}=setup('10 IF PEEK(&HC100)=1 THEN 200\n20 ON STOP GOSUB 100:STOP ON\n30 A$=INPUT$(1):POKE &HC101,ASC(A$):END\n100 B$=INPUT$(1):POKE &HC100,1:RUN\n200 C$=INPUT$(1):POKE &HC102,ASC(C$):END');
  assert.equal(machine.runSlice(100),false);events.push({kind:'stop'});assert.equal(machine.runSlice(100),false);
  keys.push('B');assert.equal(machine.runSlice(100),false);assert.equal(machine.state.MEM[0xc100],1);
  keys.push('C');assert.equal(machine.runSlice(100),true);
  assert.equal(machine.hasPendingStatement(),false);assert.deepEqual([...machine.state.MEM.slice(0xc100,0xc103)],[1,0,67]);
});
