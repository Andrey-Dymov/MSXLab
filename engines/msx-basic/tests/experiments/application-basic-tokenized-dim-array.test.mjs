// Synthetic tokenized DIM and array indexing, used in corpus programs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
const write=(addr,expr)=>[0x98,32,0x0c,...word(addr),44,...expr];
const text=s=>Array.from(s,c=>c.charCodeAt(0));
test('tokenized DIM numeric and string arrays match MSX1 PAL',()=>{
 const bytes=program([
  [10,[0x86,32,...text('A('),0x13,44,0x13,...text('),B$('),0x13,41]],
  [20,[...text('A('),0x13,44,0x12,41,0xef,0x0f,17,58,...text('B$('),0x13,41,0xef,...text('"OK"')]],
  [30,write(0xc101,[...text('A('),0x13,44,0x12,41])],
  [40,write(0xc102,[0xff,0x92,...text('(B$('),0x13,...text('))')])],
  [50,[...poke(0xc100,1),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,17,2]);
});
