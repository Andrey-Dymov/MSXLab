import test from 'node:test';
import assert from 'node:assert/strict';
import { createState, TEMPST } from '../../src/experiments/application-basic/port6502/state.mjs';
import { createStorage } from '../../src/experiments/application-basic/port6502/storage.mjs';

test('state contains a byte-addressed memory, aliases and wrapping stack', () => {
  const s = createState();
  s.B.FORPNT = 123; assert.equal(s.B.LSTPNT, 123); s.B.GARBFL = 0x80; assert.equal(s.B.DORES, 0x80);
  s.SP = 0; s.PSHA(42); assert.equal(s.MEM[256], 42); assert.equal(s.SP, 255); assert.equal(s.PLA(), 42);
  s.wr16(0xffff, 0x1234); assert.equal(s.rd16(0xffff), 0x1234);
});
test('FNDLIN finds existing and insertion points in linked program', () => {
  const s = createState(), { B } = s, api = createStorage(s);
  B.TXTTAB = 0x3000; s.wr16(0x3000, 0x3008); s.wr16(0x3002, 10); s.wr16(0x3008, 0x3010); s.wr16(0x300a, 30); s.wr16(0x3010, 0);
  B.LINNUM = 10; api.FNDLIN(); assert.equal(s.C, true); assert.equal(B.LOWTR, 0x3000);
  B.LINNUM = 20; api.FNDLIN(); assert.equal(s.C, false); assert.equal(B.LOWTR, 0x3008);
  B.LINNUM = 40; api.FNDLIN(); assert.equal(B.LOWTR, 0x3010);
});
test('BLTUC moves an overlapping block upward preserving bytes', () => {
  const s = createState(), { B, MEM } = s, api = createStorage(s);
  MEM.set([1,2,3,4], 0x5000); B.LOWTR = 0x5000; B.HIGHTR = 0x5003; B.HIGHDS = 0x5005;
  api.BLTUC(); assert.deepEqual([...MEM.slice(0x5002, 0x5006)], [1,2,3,4]);
});
test('allocates and frees string descriptors and compacts active strings', () => {
  const s = createState(), { B, MEM } = s, api = createStorage(s);
  B.MEMSIZ = B.FRETOP = 0x8000; B.STREND = B.ARYTAB = B.VARTAB = 0x3000; B.TEMPPT = TEMPST;
  s.A = 3; api.GETSPA(); assert.equal(B.FRETOP, 0x7ffd); MEM.set([65,66,67], 0x7ffd);
  s.DSCTMP.set([3,0xfd,0x7f]); api.PUTNEW(); assert.equal(B.TEMPPT, TEMPST + 3);
  B.FRETOP = 0x7ff8; api.GARBA2(); assert.equal(B.FRETOP, 0x7ffd); assert.deepEqual([...MEM.slice(0x7ffd,0x8000)], [65,66,67]);
  api.FREFAC(); assert.equal(B.FRETOP, 0x8000); assert.equal(B.TEMPPT, TEMPST);
});
test('CLEARC resets memory pointers and invokes host services', () => {
  const events = [], s = createState({ io_close_all: () => events.push('close'), def_clear: () => events.push('def') });
  const api = createStorage(s), { B } = s; B.MEMSIZ=0x8000; B.TXTTAB=0x3000; B.VARTAB=0x3456; B.OLDTXT=0xabcd; B.SUBFLG=1;
  api.CLEARC(); assert.deepEqual(events, ['close','def']); assert.equal(B.FRETOP, 0x8000); assert.equal(B.ARYTAB, 0x3456); assert.equal(B.STREND, 0x3456); assert.equal(B.DATPTR, 0x2fff); assert.equal(B.OLDTXT, 0xcd); assert.equal(s.SP, 251);
});
