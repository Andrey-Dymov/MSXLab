import test from 'node:test';
import assert from 'node:assert/strict';
import {TOKENS as T} from '../../src/experiments/application-basic/port6502/tables.mjs';
import {buildRenumCandidate} from '../../src/experiments/application-basic/port6502/msx-renum-candidate.mjs';
import {snapshotRenumProgram} from '../../src/experiments/application-basic/port6502/msx-renum-snapshot.mjs';

test('RENUM takes an isolated bounded snapshot of linked program lines',()=>{
 const memory=new Uint8Array(65536),body=Uint8Array.of(T.GOTOTK,49,48);
 const candidate=buildRenumCandidate([{number:10,body}],{start:10,from:null,increment:10},{startAddress:0x8000,maxEndAddress:0x9000});
 memory.set(candidate.image,0x8000);
 const lines=snapshotRenumProgram(memory,0x8000,0x8000+candidate.image.length);
 assert.equal(lines[0].number,10);assert.deepEqual(lines[0].body,body);
 lines[0].body[0]=0;assert.equal(memory[0x8004],T.GOTOTK);
});

test('RENUM snapshot rejects invalid links and premature terminators',()=>{
 const memory=new Uint8Array(65536);memory[0x8000]=4;memory[0x8001]=0x80;
 assert.throws(()=>snapshotRenumProgram(memory,0x8000,0x8010),RangeError);
 memory[0x8000]=8;memory[0x8002]=10;memory[0x8004]=T.PRINTK;memory[0x8005]=0;memory[0x8006]=65;
 assert.throws(()=>snapshotRenumProgram(memory,0x8000,0x800a),RangeError);
});
