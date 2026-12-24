import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('MOTOR ON, OFF and toggle delegate to the host motor', () => {
  const changes=[];
  const m=createMachine({dialect:'msx',setTapeMotor:on=>{changes.push(on);}});
  m.initialize();m.loadText('10 MOTOR ON:MOTOR:MOTOR OFF:MOTOR\n20 POKE &HC100,1:END');
  m.run({maxStatements:100});
  assert.equal(m.state.MEM[0xc100],1);assert.deepEqual(changes,[true,false,false,true]);
});

test('MOTOR explicitly reports a missing device', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 MOTOR ON:END');
  assert.throws(()=>m.run({maxStatements:100}),/кассетный мотор не подключён/);
});
