// Synthetic tokenized RND range check, used in corpus programs.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
const text=s=>Array.from(s,c=>c.charCodeAt(0));
const assign=name=>[...text(name),0xef,0xff,0x88,40,0x12,41];
const condition=(name,address,value)=>[0x8b,32,...text(name),0xee,0xef,0x11,32,0xf6,32,...text(name),0xf0,0x12,32,0xda,32,...poke(address,value)];
test('tokenized RND values are in the MSX1 PAL range',()=>{
 const bytes=program([
  [10,[...assign('X'),58,...condition('X',0xc101,11)]],
  [20,[...assign('Y'),58,...condition('Y',0xc102,22)]],
  [30,[...poke(0xc100,1),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,11,22]);
});
