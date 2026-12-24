// Synthetic tokenized nested FOR/NEXT, used in corpus programs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
const write=(addr,expr)=>[0x98,32,0x0c,...word(addr),44,...expr];
const text=s=>Array.from(s,c=>c.charCodeAt(0));
test('tokenized nested FOR/NEXT matches MSX1 PAL',()=>{
 const bytes=program([
  [10,[...text('N'),0xef,0x11,58,0x82,32,...text('I'),0xef,0x12,32,0xd9,32,0x13,58,0x82,32,...text('J'),0xef,0x12,32,0xd9,32,0x14,58,...text('N'),0xef,...text('N'),0xf1,0x12,58,0x83,32,...text('J'),58,0x83,32,...text('I')]],
  [20,write(0xc101,text('N'))],
  [30,write(0xc102,text('I'))],
  [40,[...poke(0xc100,1),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,6,3]);
});
