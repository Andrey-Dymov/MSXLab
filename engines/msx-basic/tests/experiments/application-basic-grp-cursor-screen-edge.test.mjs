import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
test('GRP cursor wraps at right and bottom edges as in the selected PAL cases',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:OPEN "GRP:" AS #1\n20 PSET (248,24):PRINT #1,"   ";\n30 POKE &HC100,PEEK(&HFCB7):POKE &HC101,PEEK(&HFCB8):POKE &HC102,PEEK(&HFCB9)\n40 PSET (252,184):PRINT #1,"  ";\n50 POKE &HC103,PEEK(&HFCB7):POKE &HC104,PEEK(&HFCB8):POKE &HC105,PEEK(&HFCB9)\n60 PSET (248,24):PRINT #1," "\n70 POKE &HC106,PEEK(&HFCB7):POKE &HC107,PEEK(&HFCB8):POKE &HC108,PEEK(&HFCB9):END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc109)),[16,0,32,8,0,0,0,0,40]);
});

test('GRP CR advances a row and wraps at bottom; LF alone is ignored, as on PAL',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:OPEN "GRP:" AS #1\n20 PSET (16,24):PRINT #1,CHR$(10);\n30 FOR I=0 TO 3:POKE &HC100+I,PEEK(&HFCB7+I):NEXT I\n40 PSET (16,24):PRINT #1,CHR$(13);\n50 FOR I=0 TO 3:POKE &HC104+I,PEEK(&HFCB7+I):NEXT I\n60 PSET (16,24):PRINT #1,CHR$(13)+CHR$(10);\n70 FOR I=0 TO 3:POKE &HC108+I,PEEK(&HFCB7+I):NEXT I\n80 PSET (16,184):PRINT #1,CHR$(13)+CHR$(10);\n90 FOR I=0 TO 3:POKE &HC10C+I,PEEK(&HFCB7+I):NEXT I:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc110)),[16,0,24,0,0,0,32,0,0,0,32,0,0,0,0,0]);
});

test('GRP label after PRESET matches selected PAL cursor positions',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:OPEN "GRP:" AS #1:COLOR 1\n20 PRESET (92,140):PRINT #1,"THE END"\n30 FOR I=0 TO 3:POKE &HC100+I,PEEK(&HFCB7+I):NEXT I\n40 PRESET (92,141):PRINT #1,"THE END"\n50 FOR I=0 TO 3:POKE &HC104+I,PEEK(&HFCB7+I):NEXT I:END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc108)),[0,0,148,0,0,0,149,0]);
});

test('GRP empty glyph row preserves existing graphics in the selected PAL case',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 SCREEN 2:COLOR 15,4,4:OPEN "GRP:" AS #1\n20 LINE (16,24)-(23,31),6,BF:PSET (16,24),6:PRINT #1,"A";\n30 POKE &HC100,PEEK(&HFCB7):POKE &HC101,PEEK(&HFCB9)\n40 POKE &HC102,VPEEK(&H317):POKE &HC103,VPEEK(&H2317)\n50 POKE &HC104,POINT(16,31):POKE &HC105,POINT(23,31):END');
 m.run({maxStatements:1000});assert.deepEqual(Array.from(m.state.MEM.slice(0xc100,0xc106)),[24,24,0,6,6,6]);
});
