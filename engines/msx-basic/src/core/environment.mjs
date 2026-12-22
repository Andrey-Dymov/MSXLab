import { Memory } from './memory.mjs';

/** An explicit placeholder for a device whose hardware behaviour is not implemented. */
export class DeviceNotImplementedError extends Error {
  constructor(device, operation) {
    super(`${device}.${operation} is not implemented`);
    this.name = 'DeviceNotImplementedError';
    this.device = device;
    this.operation = operation;
  }
}

function missingDevice(name, operations) {
  return Object.freeze(Object.fromEntries(operations.map(operation => [operation, () => {
    throw new DeviceNotImplementedError(name, operation);
  }])));
}

function requireOperations(device, name, operations) {
  if (!device || operations.some(operation => typeof device[operation] !== 'function')) {
    throw new TypeError(`${name} must implement ${operations.join(', ')}`);
  }
  return device;
}

/**
 * Creates a host-independent environment. Injected devices retain their identity and
 * state. The default memory is a flat writable address space, pending slot mapping.
 */
export function createEnvironment({ memory = new Memory(), vdp, psg, input } = {}) {
  const contracts = {
    memory: ['read', 'write'],
    vdp: ['readVram', 'writeVram', 'writeRegister'],
    psg: ['readRegister', 'writeRegister'],
    input: ['readKeyboardRow', 'readJoystick'],
  };
  return Object.freeze({
    memory: requireOperations(memory, 'memory', contracts.memory),
    vdp: requireOperations(vdp ?? missingDevice('vdp', contracts.vdp), 'vdp', contracts.vdp),
    psg: requireOperations(psg ?? missingDevice('psg', contracts.psg), 'psg', contracts.psg),
    input: requireOperations(input ?? missingDevice('input', contracts.input), 'input', contracts.input),
  });
}
