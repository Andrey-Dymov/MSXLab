import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {encodeMsxText} from '../../src/experiments/application-basic/msx-encoding.mjs';
test('SAVE file,A writes MSX bytes with CRLF and an EOF marker and can reload them',()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('OUT.BAS','old');const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 PRINT "ПРИВЕТ"\n20 END');
 const before=m.saveText(),expected=encodeMsxText(before.replace(/\r?\n/g,'\r\n')+'\x1a');m.processLine('SAVE "OUT.BAS",A');assert.deepEqual(disk.exportFile('OUT.BAS'),expected);
 m.processLine('NEW');m.processLine('LOAD "OUT.BAS"');assert.equal(m.saveText(),before);
});
test('MERGE accepts a text BASIC file ending in EOF marker',()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('M.BAS',encodeMsxText('20 PRINT "ТЕСТ"\r\n\x1a'));const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 PRINT "A"\n30 END');m.processLine('MERGE "M.BAS"');assert.match(m.saveText(),/20 PRINT "ТЕСТ"/);
});
