// Synthetic 1D constants observed in an imported corpus program.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,payload)=>[0x98,32,0x0c,...word(address),44,0x1d,...payload,0xf3,0x0f,10];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
test('tokenized single BCD executes like MSX1 PAL for corpus numeric examples',()=>{
 const bytes=program([[10,poke(0xc101,[66,21,144,0])],[20,poke(0xc102,[64,144,0,0])],[30,[0x98,32,0x0c,...word(0xc100),44,0x12,58,0x81]]]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,159,9]);
});
