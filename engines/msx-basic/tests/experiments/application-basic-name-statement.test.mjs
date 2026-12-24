import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
function diskAndMachine(){const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();return {disk,m};}
test('NAME moves a binary virtual file without changing bytes',()=>{const {disk,m}=diskAndMachine();disk.importFile('OLD.BIN',Uint8Array.of(0,128,255));m.loadText('10 NAME "OLD.BIN" AS "NEW.BIN":END');m.run({maxStatements:100});assert.equal(disk.exportFile('OLD.BIN'),null);assert.deepEqual([...disk.exportFile('NEW.BIN')],[0,128,255]);});
test('NAME cannot overwrite an existing file',()=>{const {disk,m}=diskAndMachine();disk.importFile('OLD.BIN',Uint8Array.of(1));disk.importFile('NEW.BIN',Uint8Array.of(2));m.loadText('10 ON ERROR GOTO 100:NAME "OLD.BIN" AS "NEW.BIN":END\n100 POKE &HC100,ERR:END');m.run({maxStatements:100});assert.deepEqual([...disk.exportFile('OLD.BIN')],[1]);assert.deepEqual([...disk.exportFile('NEW.BIN')],[2]);assert.equal(m.state.MEM[0xc100],65);});
