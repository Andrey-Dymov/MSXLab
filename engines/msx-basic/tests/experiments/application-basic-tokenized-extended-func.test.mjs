// Synthetic extended CHR$ tokens as used in tokenized corpus programs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
const write=(addr,expr)=>[0x98,32,0x0c,...word(addr),44,...expr];
const chr=n=>[0xff,0x96,0x28,0x0f,n,0x29];
test('tokenized extended CHR$ expressions match MSX1 PAL',()=>{
 const bytes=program([
  [10,write(0xc101,[0xff,0x95,0x28,...chr(65),0x29])],
  [20,write(0xc102,[0xff,0x92,0x28,...chr(65),0xf1,...chr(66),0x29])],
  [30,[...poke(0xc100,1),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,65,2]);
});
