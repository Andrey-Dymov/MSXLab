import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

// POSIT in the MSX1 PAL BIOS stores one-based CSRX/CSRY: its result was
// measured with WebMSX for widths 29 and 40, inputs 0..255 and omitted fields.
test('LOCATE clips valid byte coordinates to the current text area', () => {
  const positions=[];
  const result=runApplicationBasic('10 SCREEN 0:LOCATE 0,0:LOCATE 39,23:LOCATE 40,24:LOCATE 255,255:LOCATE 10,10:LOCATE ,3:LOCATE 4:END',{
    locate(x,y){positions.push([x,y]);}
  });
  assert.doesNotMatch(result,/ERROR/);
  assert.deepEqual(positions,[[0,0],[39,23],[39,23],[39,23],[10,10],[10,3],[4,3]]);
});

test('LOCATE keeps omitted coordinates visible to POS and CSRLIN', () => {
  const source='10 SCREEN 0:WIDTH 40:LOCATE 3,5:LOCATE ,7:POKE &HC101,POS(0):POKE &HC102,CSRLIN\n20 LOCATE 9:POKE &HC103,POS(0):POKE &HC104,CSRLIN:END';
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText(source);m.run({maxStatements:500});
  assert.deepEqual([...m.state.MEM.slice(0xc101,0xc105)],[3,7,9,7]);
});

test('LOCATE clips against the screen width and rejects non-byte coordinates', () => {
  const positions=[];
  runApplicationBasic('10 SCREEN 1:LOCATE 32,24:LOCATE 255,255:END',{locate(x,y){positions.push([x,y]);}});
  assert.deepEqual(positions,[[31,23],[31,23]]);
  assert.match(runApplicationBasic('10 LOCATE -1,0'),/FC ERROR/);
  assert.match(runApplicationBasic('10 LOCATE 256,0'),/FC ERROR/);
});

test('LOCATE truncates fractional coordinates as the MSX BIOS does', () => {
  const positions=[];
  runApplicationBasic('10 SCREEN 1:LOCATE 1.5,1.9:LOCATE 2.5,3.5:END',{locate(x,y){positions.push([x,y]);}});
  assert.deepEqual(positions,[[1,1],[2,3]]);
});
