import test from 'node:test';
import assert from 'node:assert/strict';
import {createMsxEvents} from '../../src/experiments/application-basic/port6502/msx-events.mjs';
import {createMsxInterval} from '../../src/experiments/application-basic/port6502/msx-interval.mjs';

test('positive interval posts at frame boundary; repeated elapsed frames coalesce',()=>{
 const events=createMsxEvents(),timer=createMsxInterval(events);events.register('interval',0,100);timer.configure(3);timer.setMode('on');
 timer.advance(2);assert.equal(events.next(),undefined);timer.advance(1);assert.equal(events.next().line,100);
});
test('STOP retains a pending interval until ON and OFF clears it',()=>{
 const events=createMsxEvents(),timer=createMsxInterval(events);events.register('interval',0,100);timer.configure(2);timer.setMode('stop');timer.advance(2);assert.equal(events.next(),undefined);
 timer.setMode('on');assert.equal(events.next().line,100);timer.setMode('off');assert.equal(events.next(),undefined);
});
test('OFF ignores frames and explicit reset clears events',()=>{
 const events=createMsxEvents(),timer=createMsxInterval(events);events.register('interval',0,100);timer.configure(2);timer.setMode('off');timer.advance(10);timer.setMode('on');assert.equal(events.next(),undefined);
 timer.advance(2);assert.equal(events.next().line,100);timer.reset();assert.equal(events.next(),undefined);
});
