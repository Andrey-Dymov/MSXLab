import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MSX arrays accept more than sixteen dimensions within available memory',()=>{
  const indices=Array(17).fill('0').join(',');
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText(`10 DIM A(${indices})\n20 A(${indices})=42\n30 POKE &HC100,A(${indices}):END`);
  m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],42);
});
