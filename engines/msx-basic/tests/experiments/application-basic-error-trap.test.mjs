import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

const run = source => {
  const m=createMachine({dialect:'msx',openChannel(){return null;}});m.initialize();m.clearOutput();m.loadText(source);m.run();return m.getOutput();
};

test('ERROR 5 provides ERR 5 and resumes the same line',()=>{
  const out=run('10 ON ERROR GOTO 100\n20 ERROR 5:PRINT "AFTER"\n30 END\n100 PRINT ERR;ERL:RESUME NEXT');
  assert.match(out,/5\s+20/);assert.match(out,/AFTER/);
});

test('missing file branches to handler with ERR 53 and ERL; RESUME NEXT reaches following statement',()=>{
  const out=run('10 ON ERROR GOTO 100\n20 A=7:OPEN "MISSING.TXT" FOR INPUT AS #1:PRINT "AFTER";A\n30 END\n100 PRINT ERR;ERL:RESUME NEXT');
  assert.match(out,/53\s+20/);assert.match(out,/AFTER\s*7/);assert.doesNotMatch(out,/ERROR/);
});

test('RESUME retries failing statement with state saved; RESUME line redirects',()=>{
  assert.match(run('10 ON ERROR GOTO 100\n20 A=1:X=1/(A-1):PRINT A:END\n100 A=2:RESUME'),/\s2\s/);
  assert.match(run('10 ON ERROR GOTO 100\n20 X=1/0:END\n30 PRINT "OK":END\n100 RESUME 30'),/OK/);
});

test('ON ERROR GOTO 0 disables trap and an error in the handler is not trapped again',()=>{
  assert.match(run('10 ON ERROR GOTO 100:ON ERROR GOTO 0\n20 X=1/0:END\n100 PRINT "HANDLED":END'),/ERROR/);
  const out=run('10 ON ERROR GOTO 100\n20 X=1/0:END\n100 X=1/0:RESUME NEXT');assert.match(out,/ERROR/);
  const disabled=run('10 ON ERROR GOTO 100\n20 X=1/0:END\n100 ON ERROR GOTO 0:PRINT "BAD":END');
  assert.match(disabled,/ERROR[\s\S]*20/);assert.doesNotMatch(disabled,/BAD/);
});

test('RESUME NEXT preserves a pending GOSUB return and skips a quoted colon',()=>{
  const out=run('10 ON ERROR GOTO 100:GOSUB 40:PRINT "DONE":END\n40 OPEN "NO:FILE" FOR INPUT AS #1:PRINT "CONTINUE":RETURN\n100 RESUME NEXT');
  assert.match(out,/CONTINUE[\s\S]*DONE/);assert.doesNotMatch(out,/ERROR/);
});

test('CLEAR disables the previously registered error handler',()=>{
  const out=run('10 ON ERROR GOTO 100:CLEAR\n20 X=1/0:END\n100 PRINT "HANDLED":END');
  assert.match(out,/ERROR/);assert.doesNotMatch(out,/HANDLED/);
});
