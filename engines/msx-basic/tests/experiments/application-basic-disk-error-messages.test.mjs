import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
test('missing file reports its specific disk error and BASIC line to the host',()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}}),reported=[];const m=createMachine({...disk,dialect:'msx',reportError:info=>reported.push(info)});m.initialize();m.loadText('10 OPEN "MISSING.TXT" FOR INPUT AS #1:END');m.run({maxStatements:100});assert.equal(reported.length,1);assert.equal(reported[0].number,53);assert.equal(reported[0].line,10);assert.equal(reported[0].message,'Файл не найден');
});
