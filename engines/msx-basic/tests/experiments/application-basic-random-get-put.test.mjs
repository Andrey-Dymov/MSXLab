import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function setup(){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('REC.DAT','ABCDEFGH');const m=createMachine({...disk,dialect:'msx'});m.initialize();m.processLine('OPEN "REC.DAT" AS #1 LEN=4');return {disk,m};}
test('GET loads selected random record and LOC tracks the record number',()=>{const {m}=setup();m.processLine('GET #1,2');assert.deepEqual([...m.services.io_channel_random(1).buffer],[69,70,71,72]);assert.equal(m.services.io_channel_loc(1),2);m.processLine('GET #1,1');assert.deepEqual([...m.services.io_channel_random(1).buffer],[65,66,67,68]);assert.equal(m.services.io_channel_loc(1),1);});
test('PUT writes record buffer and implicit record advances',()=>{const {m,disk}=setup();m.services.io_channel_random(1).buffer.set([49,50,51,52]);m.processLine('PUT #1,1');m.processLine('PUT #1');assert.deepEqual([...disk.exportFile('REC.DAT')],[49,50,51,52,49,50,51,52]);assert.equal(m.services.io_channel_loc(1),2);});
test('GET rejects a partial record without changing its buffer',()=>{const {m}=setup();const entry=m.services.io_channel_random(1);entry.buffer.set([1,2,3,4]);assert.throws(()=>m.processLine('GET #1,3'),/неполная запись/);assert.deepEqual([...entry.buffer],[1,2,3,4]);});
