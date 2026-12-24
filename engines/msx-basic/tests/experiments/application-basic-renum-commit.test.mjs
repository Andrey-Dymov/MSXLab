import test from 'node:test';
import assert from 'node:assert/strict';
import {TOKENS as T} from '../../src/experiments/application-basic/port6502/tables.mjs';
import {TEMPST} from '../../src/experiments/application-basic/port6502/state.mjs';
import {buildRenumCandidate} from '../../src/experiments/application-basic/port6502/msx-renum-candidate.mjs';
import {stageRenumFromState} from '../../src/experiments/application-basic/port6502/msx-renum-stage.mjs';
import {commitRenumCandidate} from '../../src/experiments/application-basic/port6502/msx-renum-commit.mjs';

function fixture(){
 const MEM=new Uint8Array(65536),start=0x8000;
 const source=buildRenumCandidate([{number:10,body:Uint8Array.of(T.GOTOTK,49,48)}],{start:10,from:null,increment:10},{startAddress:start,maxEndAddress:0x9000});
 MEM.set(source.image,start);const end=start+source.image.length;
 const state={MEM,B:{TXTTAB:start,VARTAB:end,ARYTAB:end,STREND:end,FRETOP:0x9000,MEMSIZ:0x9000,TXTPTR:0x200,OLDTXT:0,TEMPPT:TEMPST,DATPTR:0,DATLIN:0},msxStringCapacity:200,services:{def_has_definitions:()=>false}};
 return {state,staged:stageRenumFromState(state,'100')};
}

test('RENUM commit refuses an unreviewed candidate without modifying memory',()=>{
 const {state,staged}=fixture(),before=state.MEM.slice();
 assert.throws(()=>commitRenumCandidate(state,staged),/проверка ссылок/);
 assert.deepEqual(state.MEM,before);
});

test('RENUM commit refuses stale source before modifying memory',()=>{
 const {state,staged}=fixture();staged.safeToCommit=true;state.MEM[state.B.TXTTAB+4]^=1;const before=state.MEM.slice();
 assert.throws(()=>commitRenumCandidate(state,staged),/программа изменилась/);
 assert.deepEqual(state.MEM,before);
});

test('RENUM commit replaces a certified empty-variable program image',()=>{
 // A synthetic certification exercises the isolated primitive only. The real
 // RENUM preflight deliberately never issues this certification yet.
 const {state,staged}=fixture();staged.safeToCommit=true;commitRenumCandidate(state,staged);
 assert.equal(state.MEM[state.B.TXTTAB+2],100);
 assert.equal(state.B.VARTAB,state.B.TXTTAB+staged.image.length);
 assert.equal(state.B.ARYTAB,state.B.VARTAB);assert.equal(state.B.STREND,state.B.VARTAB);
});


test('RENUM commit refuses live function, event and error-handler references',()=>{
 for(const configure of [
  state=>{state.services.def_has_definitions=()=>true;},
  state=>{state.msxEvents={hasRegisteredTargets:()=>true};},
  state=>{state.msxErrorHandler=100;}
 ]){
  const {state,staged}=fixture();staged.safeToCommit=true;configure(state);const before=state.MEM.slice();
  assert.throws(()=>commitRenumCandidate(state,staged));assert.deepEqual(state.MEM,before);
 }
});
