// Synthetic repeated RESTORE to DATA lines as in tokenized corpus programs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
const text=s=>Array.from(s,c=>c.charCodeAt(0));
const restore=(line,varname)=>[0x8c,32,0x0e,...word(line),58,0x87,32,...text(varname)];
const pokeVar=(address,varname)=>[0x98,32,0x0c,...word(address),44,...text(varname)];
test('tokenized repeated RESTORE to DATA lines matches MSX1 PAL',()=>{
 const bytes=program([
  [10,restore(100,'A')], [20,restore(200,'B')], [30,restore(100,'C')],
  [40,[...pokeVar(0xc101,'A'),58,...pokeVar(0xc102,'B'),58,...pokeVar(0xc103,'C'),58,...poke(0xc100,1),58,0x81]],
  [100,[0x84,32,...text('11')]], [200,[0x84,32,...text('22')]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:4},(_,i)=>m.state.MEM[0xc100+i]),[1,11,22,11]);
});
