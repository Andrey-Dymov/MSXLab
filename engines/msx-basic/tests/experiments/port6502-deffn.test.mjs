import test from 'node:test';
import assert from 'node:assert/strict';
import { createDefFunctions } from '../../src/experiments/application-basic/port6502/deffn.mjs';

test('DEF FN preserves the parameter and resumes the caller', () => {
  const MEM = new Uint8Array(65536), B = { CURLIN: 10, TXTPTR: 0x100 };
  const ctx = { MEM, B, X: 0, services: {} }; const view = new DataView(MEM.buffer);
  MEM.set([164, 70, 40, 88, 41, 177, 88, 43, 49, 0], 0x100);
  MEM.set([164, 70, 40, 50, 41, 0], 0x200); view.setFloat64(0x500, 33, true);
  Object.assign(ctx.services, {
    CHRGOT: () => MEM[B.TXTPTR], CHRGET: () => MEM[++B.TXTPTR],
    SNERR: () => { throw new Error('syntax'); }, ERROR: () => { throw new Error(`error ${ctx.X}`); },
    expr_variable_by_name: (a, b) => { assert.equal(a, 88); assert.equal(b, 0); return 0x500; },
    FRMEVL_C: () => {
      if (B.TXTPTR === 0x203) { B.TXTPTR++; return 2; }
      assert.equal(B.TXTPTR, 0x106); B.TXTPTR = 0x109; return view.getFloat64(0x500, true) + 1;
    },
  });
  const fn = createDefFunctions(ctx); fn.DEF(); assert.equal(B.TXTPTR, 0x109);
  B.TXTPTR = 0x200; B.CURLIN = 20;
  assert.equal(fn.def_eval_call(), 3); assert.equal(view.getFloat64(0x500, true), 33);
  assert.equal(B.TXTPTR, 0x205); assert.equal(B.CURLIN, 20);
  fn.def_clear(); B.TXTPTR = 0x200; assert.throws(() => fn.def_eval_call(), /error 34/);
});
