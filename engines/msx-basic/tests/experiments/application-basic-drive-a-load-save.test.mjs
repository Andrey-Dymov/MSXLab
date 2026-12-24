import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {decodeBasicText} from '../../src/experiments/application-basic/runtime.mjs';

test('LOAD A: reads an existing unprefixed program',()=>{
  const files=createBrowserFiles();files.writeFile('PROBE.BAS','10 POKE &HC101,42:END\n');
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.processLine('LOAD "A:PROBE.BAS"');m.processLine('RUN');
  assert.equal(m.state.MEM[0xc101],42);
});

test('SAVE A: uses existing unprefixed file and leaves no new prefixed key',()=>{
  const files=createBrowserFiles();files.writeFile('PROBE.BAS','OLD');
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.loadText('10 PRINT 123\n20 END');m.processLine('SAVE "A:PROBE.BAS"');
  assert.match(decodeBasicText(files.exportFile('PROBE.BAS')),/PRINT 123/);assert.equal(files.readFile('A:PROBE.BAS'),null);
});

test('LOAD and SAVE A: preserve the existing distinct unprefixed key',()=>{
  const files=createBrowserFiles();files.writeFile('PROBE.BAS','PLAIN');files.writeFile('A:PROBE.BAS','10 POKE &HC101,77:END\n');
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.processLine('LOAD "A:PROBE.BAS"');m.processLine('RUN');
  assert.equal(m.state.MEM[0xc101],77);m.loadText('10 PRINT 456\n20 END');m.processLine('SAVE "A:PROBE.BAS"');
  assert.equal(files.readFile('PROBE.BAS'),'PLAIN');assert.match(decodeBasicText(files.exportFile('A:PROBE.BAS')),/PRINT 456/);
});

test('SAVE creates a new A: program without changing B: keys',()=>{
  const files=createBrowserFiles();files.writeFile('B:OTHER.BAS','OTHER');
  const m=createMachine({...files,dialect:'msx'});m.initialize();m.loadText('10 PRINT 123\n20 END');m.processLine('SAVE "A:NEW.BAS"');
  assert.match(decodeBasicText(files.exportFile('NEW.BAS')),/PRINT 123/);assert.equal(files.readFile('A:NEW.BAS'),null);assert.equal(files.readFile('B:OTHER.BAS'),'OTHER');
});
