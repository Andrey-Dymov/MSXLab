// Synthetic IF/ELSE tokens with colon prefix, observed in corpus programs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
test('tokenized IF and ELSE branches match MSX1 PAL',()=>{
 const bytes=program([
  [10,[0x8b,32,0x12,32,0xda,32,...poke(0xc101,11),58,0xa1,32,...poke(0xc101,99)]],
  [20,[0x8b,32,0x11,32,0xda,32,...poke(0xc102,99),58,0xa1,32,...poke(0xc102,22)]],
  [30,[...poke(0xc100,1),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,11,22]);
});
