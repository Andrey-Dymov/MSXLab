// Original synthetic tokenized programs; no third-party BASIC code is copied.
import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const word=n=>[n&255,n>>>8&255];
function program(body) {
 const next=0x8001+4+body.length+1;
 return Uint8Array.from([0xff,...word(next),...word(10),...body,0,0,0]);
}
function run(body) {
 const disk=createBrowserFiles({getItem(){throw Error('in-memory only');}});
 disk.importFile('PROGRAM.BAS',program(body));
 const m=createMachine({...disk,dialect:'msx'});m.initialize();m.processLine('RUN "PROGRAM.BAS"',{maxStatements:500});return disk;
}
const text=s=>Array.from(s,c=>c.charCodeAt(0));
const hexC300=[0x0c,0x00,0xc3], integer256=[0x1c,0x00,0x01];
test('synthetic tokenized POKE and BSAVE write actual RAM bytes',()=>{
 const body=[0x98,32,...hexC300,44,0x0f,42,58,0xd0,32,...text('"X.BIN",'),...hexC300,44,...hexC300,58,0x81];
 assert.deepEqual([...run(body).exportFile('X.BIN')],[254,0,195,0,195,0,195,42]);
});
test('synthetic tokenized SCREEN, VPOKE and BSAVE ,S write actual VRAM bytes',()=>{
 const body=[0xc5,32,0x13,58,0xc6,32,...integer256,44,0x0f,11,58,0xd0,32,...text('"V.BIN",'),...integer256,44,...integer256,...text(',S'),58,0x81];
 assert.deepEqual([...run(body).exportFile('V.BIN')],[254,0,1,0,1,0,1,11]);
});
