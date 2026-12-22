import assert from 'node:assert/strict';
import test from 'node:test';
import { usrTableAddress } from '../../src/rom/usr-table-address.mjs';

test('$5007 forms the USR vector address and preserves the BASIC pointer', () => {
  assert.deepEqual(usrTableAddress({ bc: 2, hl: 0xabcd, flags: 0 }), { de: 0xf39c, hl: 0xabcd, f: 0x20 });
});

test('$5007 wraps address and preserves S/Z/PV', () => {
  assert.deepEqual(usrTableAddress({ bc: 0x0c66, hl: 0x4321, flags: 0xc4 }), { de: 0, hl: 0x4321, f: 0xd5 });
});
