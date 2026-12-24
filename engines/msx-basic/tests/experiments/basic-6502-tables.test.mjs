import test from 'node:test';
import assert from 'node:assert/strict';
import {CRUNCH, BUF} from '../../src/experiments/application-basic/port6502/crunch.mjs';
import {RESLST,TOKENS,ERRTXT,STMDSP_NAMES,FUNDSP_NAMES,OPTAB_NAMES,tablesInit} from '../../src/experiments/application-basic/port6502/tables.mjs';

test('reserved words, dispatch and errors match the Apple C tables', () => {
  assert.equal(RESLST.length,75);
  assert.equal(TOKENS.PRINTK,0x98);
  assert.equal(TOKENS.DATATK,0x83);
  assert.equal(TOKENS.REMTK,0x8f);
  assert.equal(STMDSP_NAMES.length,34);
  assert.equal(FUNDSP_NAMES.length,23);
  assert.equal(OPTAB_NAMES.length,10);
  assert.equal(ERRTXT[10],'/0');
  assert.throws(()=>tablesInit({}), /Missing BASIC handler/);
});

test('CRUNCH agrees with C port for data, quoted strings, remarks and shorthand', () => {
  const vectors = [
    ['PRINT 1+1','982031a93100'],
    ['DATA PRINT,1:PRINT 4','83205052494e542c313a98203400'],
    ['REM PRINT','8f205052494e5400'],
    ['PRINT "PRINT"','9820225052494e542200'],
  ];
  for(const [input, expected] of vectors) {
    const state = { MEM: new Uint8Array(65536), B: {TXTPTR:BUF}, Y:0 };
    state.MEM.set(new TextEncoder().encode(input), BUF); CRUNCH(state);
    assert.equal(Buffer.from(state.MEM.slice(BUF,BUF+state.Y-4)).toString('hex'),expected,input);
    assert.equal(state.B.TXTPTR, BUF-1);
    assert.equal(state.MEM[BUF+state.Y-3],0);
  }
});
