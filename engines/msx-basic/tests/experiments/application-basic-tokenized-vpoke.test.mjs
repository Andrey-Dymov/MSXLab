// Synthetic VPOKE operations based on addresses used in tokenized LABER.BAS.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
const word=n=>[n&255,n>>>8&255];
const poke=(address,n)=>[0x98,32,0x0c,...word(address),44,0x0f,n];
function program(lines){let address=0x8001;const bytes=[0xff];for(const [line,body] of lines){const next=address+body.length+5;bytes.push(...word(next),...word(line),...body,0);address=next;}return Uint8Array.from([...bytes,0,0]);}
const write=(addr,expr)=>[0x98,32,0x0c,...word(addr),44,...expr];
const vpeek=addr=>[0xff,0x98,40,0x0c,...word(addr),41];
const vpoke=addr=>[0xc6,32,0x1c,...word(addr),44,0x0f,170];
test('tokenized VPOKE and VPEEK match MSX1 PAL',()=>{
 const bytes=program([
  [10,[0xc5,32,0x13]],
  [20,[...vpoke(8204),58,...vpoke(8205)]],
  [30,write(0xc101,vpeek(8204))],
  [40,write(0xc102,vpeek(8205))],
  [50,[...poke(0xc100,1),58,0x81]],
 ]);
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(decodeTokenizedProgram(bytes).source);m.run({maxStatements:100});
 assert.deepEqual(Array.from({length:3},(_,i)=>m.state.MEM[0xc100+i]),[1,170,170]);
});
