import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const suffix of ['',',R'])test(`missing LOAD${suffix} retains the existing BASIC program`,()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText('10 POKE &HC101,33:END');
 const before=m.saveText();m.processLine(`LOAD "MISSING.BAS"${suffix}`);assert.equal(m.saveText(),before);m.run({maxStatements:100});assert.equal(m.state.MEM[0xc101],33);
});
