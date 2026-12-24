import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('DRAW retains B and N across A, C, S and X',()=>{
 const variants=['BC15R3','NC15R3','BA0R3','NA0R3','BS4R3','NS4R3','BXA$;','NXA$;'];
 const lines=['10 SCREEN 2:COLOR 15,4,4:A$="R3"',...variants.map((v,i)=>`${20+i*10} CLS:DRAW "BM20,20A0C15${v}":POKE &HC100+${i}*3,PEEK(&HFCB7):POKE &HC101+${i}*3,POINT(21,20):POKE &HC102+${i}*3,PEEK(&HFCB9)`),'110 END'];
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(lines.join('\n'));m.run({maxStatements:500});
 assert.deepEqual([...m.state.MEM.slice(0xc100,0xc118)],Array.from({length:8},(_,i)=>i%2?[20,15,20]:[23,4,20]).flat());
});
