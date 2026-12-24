import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

function runWithEvent(kind, mode, eventLine = 20) {
  let machine, signaled = false;
  machine = createMachine({dialect:'msx', pollEvents() {
    if (!signaled && machine.state.B.CURLIN === eventLine) { signaled = true; return [{kind, index:0}]; }
    return [];
  }});
  machine.initialize(); machine.clearOutput();
  const setup = kind === 'strig' ? `ON STRIG GOSUB 100:STRIG(0) ${mode}` : kind === 'stop' ? `ON STOP GOSUB 100:STOP ${mode}` : `ON SPRITE GOSUB 100:SPRITE ${mode}`;
  machine.loadText(`10 ${setup}\n20 PRINT "BEFORE"\n30 PRINT "AFTER"\n40 END\n100 PRINT "EVENT":GOSUB 200:RETURN\n200 PRINT "NESTED":RETURN`);
  machine.run(); return machine.getOutput();
}
for (const kind of ['strig','sprite','stop']) {
  test(`${kind} event invokes registered handler and resumes after nested GOSUB`, () => {
    assert.equal(runWithEvent(kind,'ON'), 'BEFORE\r\nEVENT\r\nNESTED\r\nAFTER\r\n');
  });
  test(`${kind} OFF does not invoke handler`, () => {
    assert.equal(runWithEvent(kind,'OFF'), 'BEFORE\r\nAFTER\r\n');
  });
}
test('STOP STOP holds Ctrl+STOP until STOP ON', () => {
  let machine, signaled = false;
  machine = createMachine({dialect:'msx', pollEvents() {
    if (!signaled && machine.state.B.CURLIN === 20) { signaled = true; return [{kind:'stop'}]; }
    return [];
  }});
  machine.initialize(); machine.clearOutput();
  machine.loadText('10 ON STOP GOSUB 100:STOP STOP\n20 PRINT "BEFORE"\n30 STOP ON\n40 PRINT "AFTER"\n50 END\n100 PRINT "EVENT":RETURN');
  machine.run(); assert.equal(machine.getOutput(), 'BEFORE\r\nEVENT\r\nAFTER\r\n');
});
test('function keys register ten handlers and dispatch the requested key', () => {
  let machine, signaled=false;
  machine=createMachine({dialect:'msx',pollEvents(){
    if(!signaled && machine.state.B.CURLIN===20){signaled=true;return [{kind:'key',index:9}];}
    return [];
  }});
  machine.initialize();machine.clearOutput();
  machine.loadText('10 FOR I=1 TO 10:KEY(I) ON:NEXT:ON KEY GOSUB 100,100,100,100,100,100,100,100,100,100\n20 PRINT "BEFORE"\n30 PRINT "AFTER":END\n100 PRINT "KEY":RETURN');
  machine.run();assert.equal(machine.getOutput(),'BEFORE\r\nKEY\r\nAFTER\r\n');
});
test('ON KEY permits an omitted first handler', () => {
  let machine,signaled=false;
  machine=createMachine({dialect:'msx',pollEvents(){
    if(!signaled && machine.state.B.CURLIN===20){signaled=true;return [{kind:'key',index:1}];}return [];
  }});
  machine.initialize();machine.clearOutput();
  machine.loadText('10 ON KEY GOSUB ,100:KEY(2) ON\n20 PRINT "BEFORE"\n30 PRINT "AFTER":END\n100 PRINT "KEY":RETURN');
  machine.run();assert.equal(machine.getOutput(),'BEFORE\r\nKEY\r\nAFTER\r\n');
});
test('STOP holds an event until the trigger is enabled', () => {
  let machine, signaled = false;
  machine = createMachine({dialect:'msx', pollEvents() {
    if (!signaled && machine.state.B.CURLIN === 20) { signaled = true; return [{kind:'strig',index:0}]; }
    return [];
  }});
  machine.initialize(); machine.clearOutput();
  machine.loadText('10 ON STRIG GOSUB 100:STRIG(0) STOP\n20 PRINT "BEFORE"\n30 STRIG(0) ON\n40 PRINT "AFTER"\n50 END\n100 PRINT "EVENT":RETURN');
  machine.run(); assert.equal(machine.getOutput(), 'BEFORE\r\nEVENT\r\nAFTER\r\n');
});

test('visible overlapping sprites signal ON SPRITE between statements', () => {
  const machine=createMachine({dialect:'msx'}); machine.initialize(); machine.clearOutput();
  machine.loadText('10 SCREEN 2:VPOKE 14336,128\n20 PUT SPRITE 0,(10,10),3,0\n30 ON SPRITE GOSUB 100:SPRITE ON\n40 PUT SPRITE 1,(10,10),5,0\n50 PRINT "AFTER":END\n100 PRINT "COLLISION":SPRITE OFF:RETURN');
  machine.run(); assert.match(machine.getOutput(), /COLLISION[\s\S]*AFTER/);
});

test('enabling sprite detection catches existing overlap', () => {
  const machine=createMachine({dialect:'msx'});machine.initialize();machine.clearOutput();
  machine.loadText('10 SCREEN 2:VPOKE 14336,128\n20 PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),5,0\n30 ON SPRITE GOSUB 100:SPRITE ON\n40 PRINT "AFTER":END\n100 PRINT "COLLISION":SPRITE OFF:RETURN');
  machine.run(); assert.match(machine.getOutput(), /COLLISION[\s\S]*AFTER/);
});
