import assert from 'node:assert/strict';
import test from 'node:test';
import { createEnvironment, DeviceNotImplementedError, Memory } from '../../src/index.mjs';

test('default environment uses existing shared addressable memory', () => {
  const env = createEnvironment();
  assert.ok(env.memory instanceof Memory);
  env.memory.write(0xf000, 42);
  env.memory.defineByte('value', 0xf000);
  assert.equal(env.memory.namedBytes.value, 42);
  env.memory.namedBytes.value = 17;
  assert.equal(env.memory.read(0xf000), 17);
});

test('unimplemented device operations report the exact missing operation', () => {
  const env = createEnvironment();
  for (const [device, operation, args] of [
    ['vdp', 'readVram', [0]], ['vdp', 'writeVram', [0, 1]],
    ['vdp', 'writeRegister', [0, 1]], ['psg', 'readRegister', [0]],
    ['psg', 'writeRegister', [0, 1]], ['input', 'readKeyboardRow', [0]],
    ['input', 'readJoystick', [0]],
  ]) {
    assert.throws(() => env[device][operation](...args), error =>
      error instanceof DeviceNotImplementedError && error.device === device && error.operation === operation);
  }
});

test('injected devices retain state, receive arguments and remain replaceable per environment', () => {
  const writes = [];
  const vdp = { readVram: address => address + 3, writeVram: (...args) => writes.push(args), writeRegister() {} };
  const psg = { readRegister: () => 9, writeRegister() {} };
  const input = { readKeyboardRow: () => 0xff, readJoystick: () => 0 };
  const memory = new Memory();
  const env = createEnvironment({ memory, vdp, psg, input });
  assert.equal(env.memory, memory);
  assert.equal(env.vdp, vdp);
  env.vdp.writeVram(10, 12);
  assert.deepEqual(writes, [[10, 12]]);
  assert.equal(env.vdp.readVram(10), 13);
  assert.equal(env.psg.readRegister(0), 9);
  assert.equal(env.input.readKeyboardRow(0), 0xff);
  assert.notEqual(createEnvironment().memory, memory);
});

test('incomplete injected devices are rejected when the environment is constructed', () => {
  assert.throws(() => createEnvironment({ vdp: { readVram() {} } }), /vdp must implement/);
  assert.throws(() => createEnvironment({ memory: {} }), /memory must implement/);
  assert.throws(() => createEnvironment({ psg: {} }), /psg must implement/);
  assert.throws(() => createEnvironment({ input: {} }), /input must implement/);
});
