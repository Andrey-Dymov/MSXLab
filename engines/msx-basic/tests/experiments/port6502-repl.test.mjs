import test from 'node:test';
import assert from 'node:assert/strict';
import { createState } from '../../src/experiments/application-basic/port6502/state.mjs';
import { createStorage } from '../../src/experiments/application-basic/port6502/storage.mjs';
import { createIO } from '../../src/experiments/application-basic/port6502/io.mjs';
import { createInitialization } from '../../src/experiments/application-basic/port6502/init.mjs';
import { createRepl } from '../../src/experiments/application-basic/port6502/repl.mjs';
import { TOKENS, NUM_STMTS } from '../../src/experiments/application-basic/port6502/tables.mjs';

function setup() {
  const services = {}, s = createState(services), io = createIO(s), storage = createStorage(s);
  Object.assign(services, io, { def_clear() {} });
  const init = createInitialization(s, { pushByte:s.PSHA, crdo:io.CRDO, reason:storage.REASON, out:io.outs, runc:storage.RUNC });
  init.INIT();
  const deps = { ...io, ...storage, SCRTCH:init.SCRTCH, SNERR() { throw new Error('SN'); }, LET() { throw new Error('Unexpected LET'); }, GOTO() { throw new Error('Unexpected GOTO'); }, STMDSP:Array.from({ length:NUM_STMTS },()=>() => { throw new Error('Unexpected statement'); }) };
  return { s, deps, repl:createRepl(s,deps) };
}
test('loads, sorts, replaces and deletes numbered BASIC lines', () => {
  const { repl } = setup();
  repl.LOADBAS('20 PRINT 2\n10 PRINT 1\n30 END\n');
  assert.equal(repl.SAVEBAS(), '10 PRINT 1\n20 PRINT 2\n30 END\n');
  repl.processLine('20 PRINT 3');
  assert.equal(repl.SAVEBAS(), '10 PRINT 1\n20 PRINT 3\n30 END\n');
  repl.processLine('10');
  assert.equal(repl.SAVEBAS(), '20 PRINT 3\n30 END\n');
});
test('rejects direct statements and overlong lines in source files', () => {
  const { repl } = setup();
  assert.throws(() => repl.LOADBAS('PRINT 1'), /numbered BASIC line/);
  assert.throws(() => repl.LOADBAS('10 '+ 'X'.repeat(240)), /exceeds/);
});
test('dispatches token with CHRGET positioned at first argument', () => {
  const { s, deps, repl } = setup();
  const seen = []; deps.STMDSP[TOKENS.PRINTK-TOKENS.ENDTK] = () => { seen.push(s.A); deps.CHRGET(); };
  repl.processLine('PRINT 1');
  assert.deepEqual(seen, [49]);
});
