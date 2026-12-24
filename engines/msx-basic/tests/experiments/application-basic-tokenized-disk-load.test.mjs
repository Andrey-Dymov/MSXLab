import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {cases,malformed} from '../fixtures/tokenized-basic/synthetic.mjs';

const binary=cases.find(x=>x.name==='print-small').bytes;
function machineWith(bytes){const files=createBrowserFiles();files.importFile('TEST.BAS',bytes);const m=createMachine({...files,dialect:'msx'});m.initialize();m.clearOutput();return m;}
test('LOAD followed by RUN decodes a tokenized program from the virtual disk',()=>{
 const m=machineWith(binary);m.processLine('LOAD "TEST.BAS"');m.clearOutput();m.processLine('RUN');assert.match(m.getOutput(),/2/);
});
test('RUN filename decodes a tokenized program from the virtual disk',()=>{
 const m=machineWith(binary);m.processLine('RUN "TEST.BAS"');assert.match(m.getOutput(),/2/);
});
test('malformed tokenized disk program is rejected',()=>{
 const m=machineWith(malformed.find(x=>x.name==='truncated-link').bytes);assert.throws(()=>m.processLine('RUN "TEST.BAS"'),/pointer|offset/i);
});
