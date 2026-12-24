import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(statement){const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 SCREEN 2:COLOR 15,4,4:LINE (8,8)-(25,19),15,B\n20 ${statement}:END`);m.run({maxStatements:1000});return m;}
test('PAINT fills inside an enclosed border without painting outside',()=>{
 const m=execute('PAINT (16,13),15');const p=m.state.msxVideo.pixels();assert.equal(p[13*256+16],15);assert.equal(p[0],4);assert.deepEqual(m.state.graphicsCursor,{x:16,y:13});assert.doesNotMatch(m.getOutput(),/ERROR/);
});
test('PAINT STEP sets the relative cursor and PAINT on border is harmless',()=>{
 const m=execute('PSET(16,13),4:PAINT STEP(1,1),15');assert.deepEqual(m.state.graphicsCursor,{x:17,y:14});assert.equal(m.state.msxVideo.pixels()[14*256+17],15);assert.doesNotMatch(m.getOutput(),/ERROR/);
});
