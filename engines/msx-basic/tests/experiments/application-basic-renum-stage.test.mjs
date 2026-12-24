import test from 'node:test';
import assert from 'node:assert/strict';
import {TOKENS as T} from '../../src/experiments/application-basic/port6502/tables.mjs';
import {buildRenumCandidate} from '../../src/experiments/application-basic/port6502/msx-renum-candidate.mjs';
import {stageRenumFromState} from '../../src/experiments/application-basic/port6502/msx-renum-stage.mjs';

test('RENUM stages a candidate from BASIC state without modifying program memory',()=>{
 const memory=new Uint8Array(65536),start=0x8000;
 const source=buildRenumCandidate([{number:10,body:Uint8Array.of(T.GOTOTK,49,48)}],{start:10,from:null,increment:10},{startAddress:start,maxEndAddress:0x9000});
 memory.set(source.image,start);const end=start+source.image.length,before=memory.slice();
 const state={MEM:memory,B:{TXTTAB:start,VARTAB:end,ARYTAB:end,STREND:end,FRETOP:0x9000,MEMSIZ:0x9000},msxStringCapacity:200};
 const staged=stageRenumFromState(state,'100');
 assert.deepEqual([...staged.mapping],[[10,100]]);assert.equal(staged.safeToCommit,false);
 assert.deepEqual(memory,before);assert.deepEqual(staged.sourceImage,source.image);
});

test('RENUM stage rejects a broken memory layout',()=>{
 assert.throws(()=>stageRenumFromState({MEM:new Uint8Array(65536),B:{TXTTAB:10,VARTAB:5,ARYTAB:5,STREND:5,FRETOP:20,MEMSIZ:20}}),RangeError);
});
