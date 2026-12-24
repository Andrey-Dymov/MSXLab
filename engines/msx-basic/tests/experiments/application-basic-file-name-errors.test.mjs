import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const [statement,expected] of [['KILL "B:FILE.BAS"',62],['KILL ""',56],['NAME "A*.BAS" AS "NEW.BAS"',56],['COPY "A.TXT" TO "B:NEW.TXT"',62]])test(`${statement} reports the relevant MSX file error`,()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});disk.importFile('A.TXT','A');const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText(`10 ON ERROR GOTO 100:${statement}:END\n100 POKE &HC100,ERR:END`);m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],expected);assert.deepEqual(disk.listFiles(),['A.TXT']);
});
