import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const statement of ['OPEN "B:OUT.TXT" FOR OUTPUT AS #1','LOAD "B:IN.BAS"','SAVE "B:OUT.BAS",A','BLOAD "B:IN.BIN"','BSAVE "B:OUT.BIN",0,1'])test(`${statement} rejects an unsupported virtual drive`,()=>{
 const disk=createBrowserFiles({getItem(){throw Error('in-memory');}});const m=createMachine({...disk,dialect:'msx'});m.initialize();m.loadText(`10 ON ERROR GOTO 100:${statement}:END\n100 POKE &HC100,ERR:END`);m.run({maxStatements:100});assert.equal(m.state.MEM[0xc100],62);assert.deepEqual(disk.listFiles(),[]);
});
test('another host can provide a B: drive without browser restrictions',()=>{
 const m=createMachine({dialect:'msx',readProgramFile:name=>name==='B:IN.BAS'?'10 POKE &HC101,42:END':null});m.initialize();m.processLine('RUN "B:IN.BAS"');assert.equal(m.state.MEM[0xc101],42);
});
