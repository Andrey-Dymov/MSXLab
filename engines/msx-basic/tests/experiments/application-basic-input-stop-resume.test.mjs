import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

function prepare() {
  const keys=[],events=[];
  const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});
  machine.initialize();
  machine.loadText('10 ON STOP GOSUB 100:STOP ON\n20 A$=INPUT$(1):POKE &HC101,ASC(A$):END\n100 POKE &HC100,PEEK(&HC100)+1:RETURN');
  machine.prepareRun();return {machine,keys,events};
}

test('STOP handler returns to the same waiting INPUT$',()=>{
  const {machine,keys,events}=prepare();
  assert.equal(machine.runSlice(100),false);
  events.push({kind:'stop'});
  assert.equal(machine.runSlice(100),false);
  assert.equal(machine.state.MEM[0xc100],1);
  keys.push('A');machine.runSlice(100);
  assert.equal(machine.state.MEM[0xc101],65);
});

test('cancelling while STOP handler is active releases its event registration',()=>{
  const {machine,events}=prepare();
  assert.equal(machine.runSlice(100),false);
  events.push({kind:'stop'});
  assert.equal(machine.runSlice(1),false);
  assert.equal(machine.state.msxPendingStopEvent,true);
  machine.cancelPendingStatement();
  machine.state.msxEvents.signal('stop');
  assert.equal(machine.state.msxEvents.next('stop')?.kind,'stop');
});

test('nested INPUT$ in STOP handler resumes both inputs in order',()=>{
  const keys=[],events=[];
  const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});
  machine.initialize();machine.loadText('10 ON STOP GOSUB 100:STOP ON\n20 A$=INPUT$(1):POKE &HC101,ASC(A$):END\n100 B$=INPUT$(1):POKE &HC100,ASC(B$):RETURN');machine.prepareRun();
  assert.equal(machine.runSlice(100),false);
  events.push({kind:'stop'});assert.equal(machine.runSlice(100),false);
  keys.push('B');assert.equal(machine.runSlice(100),false);
  assert.equal(machine.state.MEM[0xc100],66);assert.equal(machine.state.MEM[0xc101],0);
  keys.push('A');machine.runSlice(100);assert.equal(machine.state.MEM[0xc101],65);
});
