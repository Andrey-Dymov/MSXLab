import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

for (const kind of ['key','interval']) {
  test(`${kind} handler can wait for INPUT$ while another INPUT$ is pending`,()=>{
    const keys=[],events=[];
    const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});
    machine.initialize();
    const setup=kind==='key'?'ON KEY GOSUB 100:KEY(1) ON':'ON INTERVAL=1 GOSUB 100:INTERVAL ON';
    machine.loadText(`10 ${setup}\n20 A$=INPUT$(1):POKE &HC102,ASC(A$):END\n100 POKE &HC100,1:B$=INPUT$(1):POKE &HC101,ASC(B$):RETURN`);
    machine.prepareRun();
    assert.equal(machine.runSlice(100),false);
    assert.equal(machine.hasPendingStatement(),true);
    if(kind==='key')events.push({kind:'key',index:0});
    else machine.state.msxInterval.advance(1);
    assert.equal(machine.runSlice(100),false);
    assert.equal(machine.state.MEM[0xc100],1);
    assert.equal(machine.state.MEM[0xc101],0);
    keys.push('B');
    assert.equal(machine.runSlice(100),false);
    assert.equal(machine.state.MEM[0xc101],66);
    assert.equal(machine.state.MEM[0xc102],0);
    keys.push('A');machine.runSlice(100);
    assert.equal(machine.state.MEM[0xc102],65);
  });
}

test('KEY then INTERVAL nest three waiting INPUT$ expressions',()=>{
  const keys=[],events=[];
  const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});
  machine.initialize();machine.loadText('10 ON KEY GOSUB 100:KEY(1) ON:ON INTERVAL=1 GOSUB 200:INTERVAL ON\n20 A$=INPUT$(1):POKE &HC102,ASC(A$):END\n100 B$=INPUT$(1):POKE &HC101,ASC(B$):RETURN\n200 C$=INPUT$(1):POKE &HC100,ASC(C$):RETURN');machine.prepareRun();
  assert.equal(machine.runSlice(100),false);
  events.push({kind:'key',index:0});assert.equal(machine.runSlice(100),false);
  machine.state.msxInterval.advance(1);assert.equal(machine.runSlice(100),false);
  keys.push('C');assert.equal(machine.runSlice(100),false);assert.equal(machine.state.MEM[0xc100],67);
  keys.push('B');assert.equal(machine.runSlice(100),false);assert.equal(machine.state.MEM[0xc101],66);
  keys.push('A');machine.runSlice(100);assert.equal(machine.state.MEM[0xc102],65);
});

test('a second KEY event nests while the first handler waits for INPUT$',()=>{
  const keys=[],events=[];
  const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});
  machine.initialize();
  machine.loadText('10 ON KEY GOSUB 100,200:KEY(1) ON:KEY(2) ON\n20 A$=INPUT$(1):POKE &HC104,ASC(A$):END\n100 POKE &HC100,1:B$=INPUT$(1):POKE &HC103,ASC(B$):RETURN\n200 POKE &HC101,1:C$=INPUT$(1):POKE &HC102,ASC(C$):RETURN');
  machine.prepareRun();
  assert.equal(machine.runSlice(100),false);
  events.push({kind:'key',index:0});
  assert.equal(machine.runSlice(100),false);
  assert.equal(machine.state.MEM[0xc100],1);
  events.push({kind:'key',index:1});
  assert.equal(machine.runSlice(100),false);
  assert.equal(machine.state.MEM[0xc101],1);
  keys.push('C');assert.equal(machine.runSlice(100),false);
  assert.equal(machine.state.MEM[0xc102],67);
  assert.equal(machine.state.MEM[0xc103],0);
  keys.push('B');assert.equal(machine.runSlice(100),false);
  assert.equal(machine.state.MEM[0xc103],66);
  assert.equal(machine.state.MEM[0xc104],0);
  keys.push('A');machine.runSlice(100);
  assert.equal(machine.state.MEM[0xc104],65);
});
