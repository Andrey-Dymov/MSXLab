import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createMsxTime} from '../../src/experiments/application-basic/port6502/msx-time.mjs';

test('TIME shares JIFFY bytes and rolls over at 65536 frames',()=>{
 const mem=new Uint8Array(65536),time=createMsxTime(mem);time.write(65535);assert.equal(mem[0xfc9e],255);assert.equal(mem[0xfc9f],255);time.advance();assert.equal(time.read(),0);time.advance(50);assert.equal(time.read(),50);
});
test('BASIC TIME and LET TIME use the same unsigned 16-bit value',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 TIME=65535:POKE &HC100,1+(TIME=65535)
20 LET TIME=65536:POKE &HC101,TIME
30 TIME=-1:POKE &HC102,PEEK(&HFC9E):POKE &HC103,PEEK(&HFC9F):END`);m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc104)),[0,0,255,255]);assert.doesNotMatch(m.getOutput(),/ERROR/);
});
test('TIME advances on host frame ticks and exits a timing loop',()=>{
 let m,ticks=0;m=createMachine({dialect:'msx',pollEvents(){if(ticks++%3===0)m.state.msxTime.advance();return [];}});m.initialize();m.loadText('10 TIME=0\n20 IF TIME<3 THEN 20\n30 POKE &HC100,1:END');m.run({maxStatements:1000});assert.equal(m.state.MEM[0xc100],1);
});
