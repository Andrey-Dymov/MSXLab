// Synthetic tokenized PSET and POINT, used in corpus programs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
const write=(addr,expr)=>[0x98,32,0x0c,...word(addr),44,...expr];
const point=(x,y)=>[0xed,40,0x0f,x,44,0x0f,y,41];
test('tokenized PSET STEP and POINT match MSX1 PAL',()=>{
 const bytes=program([
  [10,[0xc5,32,0x13]],
  [20,[0xc2,40,0x0f,10,44,0x0f,20,41,44,0x17]],
  [30,write(0xc101,point(10,20))],
  [40,[0xc2,32,0xdc,40,0x12,44,0x12,41,44,0x18]],
  [50,write(0xc102,point(11,21))],
  [60,[...poke(0xc100,1),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,6,7]);
});
