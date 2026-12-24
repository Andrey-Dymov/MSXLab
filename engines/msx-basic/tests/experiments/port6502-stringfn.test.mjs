import test from 'node:test';
import assert from 'node:assert/strict';
import { createStringFunctions } from '../../src/experiments/application-basic/port6502/stringfn.mjs';

test('LEN and ASC read the descriptor; CHR allocates a one-byte string', () => {
  const ctx = { MEM: new Uint8Array(65536), B: { FACSTR: 0x100, FAC: 0 }, DSCTMP: new Uint8Array(3), A: 0, services: {} };
  let puts = 0;
  Object.assign(ctx.services, { FCERR() { throw new Error('FC'); }, GETSPA() { assert.equal(ctx.A, 1); ctx.B.FRESPC = 0x500; }, PUTNEW() { puts++; } });
  ctx.MEM.set([2, 0x00, 0x03], 0x100); ctx.MEM.set([65, 66], 0x300);
  const fn = createStringFunctions(ctx);
  fn.LEN(); assert.equal(ctx.B.FAC, 2); assert.equal(ctx.B.VALTYP, 0);
  fn.ASC(); assert.equal(ctx.B.FAC, 65);
  ctx.B.FAC = 67.9; fn.CHR(); assert.equal(ctx.MEM[0x500], 67); assert.deepEqual([...ctx.DSCTMP], [1, 0, 5]); assert.equal(puts, 1);
  ctx.B.FAC = 256; assert.throws(() => fn.CHR(), /FC/);
  ctx.MEM[0x100] = 0; assert.throws(() => fn.ASC(), /FC/);
});

test('VAL accepts numeric prefixes and STR allocates formatted numeric text', () => {
  const ctx = { MEM: new Uint8Array(65536), B: { FACSTR: 0x100, FAC: 0 }, DSCTMP: new Uint8Array(3), A: 0, services: {} };
  Object.assign(ctx.services, { FCERR() { throw new Error('FC'); }, GETSPA() { ctx.B.FRESPC = 0x500; }, PUTNEW() {} });
  ctx.MEM.set([5, 0x00, 0x03], 0x100); ctx.MEM.set([...Buffer.from('12.5x')], 0x300);
  const fn = createStringFunctions(ctx); fn.VAL(); assert.equal(ctx.B.FAC, 12.5);
  fn.STR(); assert.equal(Buffer.from(ctx.MEM.slice(0x500, 0x505)).toString(), ' 12.5');
  assert.deepEqual([...ctx.DSCTMP], [5, 0, 5]);
});
