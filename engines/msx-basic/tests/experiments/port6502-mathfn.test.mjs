import test from 'node:test';
import assert from 'node:assert/strict';
import { createMathFunctions } from '../../src/experiments/application-basic/port6502/mathfn.mjs';

function setup() {
  const calls = [];
  const ctx = { MEM: new Uint8Array(65536), B: { FAC: 0, TRMPOS: 7, FRETOP: 0x8000, STREND: 0x1000 }, X: 0,
    services: { FCERR() { throw new Error('FC'); }, ERROR() { throw new Error('ERROR'); }, GARBA2() { calls.push('GARBA2'); } } };
  return { ctx, calls, fn: createMathFunctions(ctx) };
}
test('math operations and host memory callbacks preserve the C port contract', () => {
  const { ctx, calls, fn } = setup();
  ctx.B.FAC = -1.5; fn.INTF(); assert.equal(ctx.B.FAC, -2);
  fn.SGN(); assert.equal(ctx.B.FAC, -1); fn.ABSF(); assert.equal(ctx.B.FAC, 1);
  ctx.B.FAC = 9; fn.SQR(); assert.equal(ctx.B.FAC, 3);
  ctx.B.FAC = 0; assert.throws(() => fn.LOGF(), /FC/);
  ctx.B.FAC = -1; assert.throws(() => fn.SQR(), /FC/);
  ctx.B.FAC = 1000; assert.throws(() => fn.EXPF(), /ERROR/); assert.equal(ctx.X, 10);
  fn.FRE(); assert.equal(ctx.B.FAC, 0x7000); assert.deepEqual(calls, ['GARBA2']);
  fn.POS(); assert.equal(ctx.B.FAC, 7);
  ctx.MEM[65535] = 241; ctx.B.FAC = -1; fn.PEEK(); assert.equal(ctx.B.FAC, 241);
  ctx.B.FAC = 65536; assert.throws(() => fn.PEEK(), /FC/);
});
test('RND generates independent streams and zero repeats last value', () => {
  const a = setup(), b = setup();
  a.ctx.B.FAC = 1; b.ctx.B.FAC = 1; a.fn.RND(); b.fn.RND();
  assert.equal(a.ctx.B.FAC, b.ctx.B.FAC); const last = a.ctx.B.FAC;
  a.ctx.B.FAC = 0; a.fn.RND(); assert.equal(a.ctx.B.FAC, last);
  a.ctx.B.FAC = -0.5; b.ctx.B.FAC = -0.5; a.fn.RND(); b.fn.RND(); assert.equal(a.ctx.B.FAC, b.ctx.B.FAC);
});
test('out-of-range negative RND seed follows the reference Apple Silicon C build', () => {
  const { ctx, fn } = setup(); ctx.B.FAC = -123; fn.RND();
  ctx.B.FAC = 1; fn.RND(); assert.equal(Math.floor(ctx.B.FAC * 100), 18);
});
