import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('INTERVAL accepts -1 and 65535, rejects zero and overflow as PAL ROM',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(`10 ON ERROR GOTO 100
20 ON INTERVAL=0 GOSUB 200
30 ON INTERVAL=-1 GOSUB 200:PRINT 1
40 ON INTERVAL=65535 GOSUB 200:PRINT 2
50 ON INTERVAL=65536 GOSUB 200
60 END
100 PRINT ERR;ERL:RESUME NEXT
200 RETURN`);m.run({maxStatements:1000});const out=m.getOutput();assert.match(out,/5\s+20/);assert.match(out,/1\s+2/);assert.match(out,/6\s+50/);
});
test('ON INTERVAL calls a handler during injected frame ticks',()=>{
 let m,ticks=0;m=createMachine({dialect:'msx',pollEvents(){if(ticks++<80)m.state.msxInterval.advance(1);return [];}});m.initialize();m.clearOutput();m.loadText(`10 ON INTERVAL=5 GOSUB 100:INTERVAL ON
20 FOR I=1 TO 10:NEXT I
30 INTERVAL OFF:PRINT K:END
100 K=K+1:RETURN`);m.run({maxStatements:1000});assert.match(m.getOutput(),/[1-9]/);assert.doesNotMatch(m.getOutput(),/ERROR/);
});
