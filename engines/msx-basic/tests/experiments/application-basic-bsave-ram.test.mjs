import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function machine(source) {
 const disk=createBrowserFiles({getItem(){throw Error('blocked')}});
 const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText(source);return {m,disk};
}
test('BSAVE stores selected RAM bytes and defaults execution address to start',()=>{
 const {m,disk}=machine('10 B=5:POKE &HC300,11:POKE &HC301,22:POKE &HC302,33\n20 BSAVE "A:TEST.BIN",&HC300,&HC302\n30 PRINT B:END');
 m.run({maxStatements:500});assert.deepEqual([...disk.exportFile('TEST.BIN')],[0xfe,0,0xc3,2,0xc3,0,0xc3,11,22,33]);
 assert.match(m.getOutput(),/5/);
});
test('BSAVE accepts explicit execution address',()=>{
 const {m,disk}=machine('10 POKE &HC300,42:BSAVE "X.BIN",&HC300,&HC300,&HC301:END');
 m.run({maxStatements:500});assert.deepEqual([...disk.exportFile('X.BIN')],[0xfe,0,0xc3,0,0xc3,1,0xc3,42]);
});
test('BSAVE ,S stores selected VRAM bytes exactly as in the PAL sample',()=>{
 const {m,disk}=machine('10 SCREEN 2:VPOKE &H100,11:VPOKE &H101,22:VPOKE &H102,33\n20 BSAVE "VRAM.BIN",&H100,&H102,S:END');
 m.run({maxStatements:500});assert.deepEqual([...disk.exportFile('VRAM.BIN')],[254,0,1,2,1,0,1,11,22,33]);
});
test('unsupported VRAM range is explicit and does not create a file',()=>{
 const {m,disk}=machine('10 BSAVE "X.BIN",0,&H4000,S:END');
 assert.throws(()=>m.run({maxStatements:500}),/BSAVE ,S/);assert.equal(disk.readFile('X.BIN'),null);
});

test('BSAVE default and explicit execution headers match the selected PAL files byte for byte',()=>{
 const {m,disk}=machine('10 POKE &HC300,11:POKE &HC301,22:POKE &HC302,33\n20 BSAVE "DFLT.BIN",&HC300,&HC302\n30 BSAVE "EXEC.BIN",&HC300,&HC302,&HC301:END');
 m.run({maxStatements:500});
 assert.deepEqual([...disk.exportFile('DFLT.BIN')],[254,0,195,2,195,0,195,11,22,33]);
 assert.deepEqual([...disk.exportFile('EXEC.BIN')],[254,0,195,2,195,1,195,11,22,33]);
});
test('BSAVE VRAM accepts both an execution address and S',()=>{
 const {m,disk}=machine('10 SCREEN 2:VPOKE &H100,11:VPOKE &H101,22:VPOKE &H102,33\n20 BSAVE "V.BIN",&H100,&H102,&H101,S:END');
 m.run({maxStatements:500});assert.deepEqual([...disk.exportFile('V.BIN')],[254,0,1,2,1,1,1,11,22,33]);
});
