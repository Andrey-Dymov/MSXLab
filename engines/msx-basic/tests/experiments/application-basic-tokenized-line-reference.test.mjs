// Synthetic tokenized program; exercises line-number operands (0x0e).
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const ref=n=>[0x0e,...word(n)];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
test('tokenized GOSUB and ON GOTO line references match MSX1 PAL',()=>{
 const bytes=program([
  [10,[0x8d,32,...ref(100)]],
  [20,[0x95,32,0x13,32,0x89,32,...ref(300),44,...ref(200)]],
  [30,[...poke(0xc100,2),58,0x81]],
  [100,[...poke(0xc101,17),58,0x8e]],
  [200,[...poke(0xc102,22),58,...poke(0xc100,1),58,0x81]],
  [300,[...poke(0xc100,3),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,17,22]);
});
