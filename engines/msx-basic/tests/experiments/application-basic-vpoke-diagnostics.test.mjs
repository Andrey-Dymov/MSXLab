// Corpus first-error attribution probes, not a complete conformance suite.
import test from 'node:test';
import assert from 'node:assert/strict';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
function execute(source) {
  const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(source);m.run({maxStatements:1000});return m.getOutput();
}
for (const [label,source,expected] of [
 ['simple variable', '10 A=1:I=0:VPOKE I,A:PRINT VPEEK(0):END',/\b1\b/],
 ['hex DATA and VAL', '10 READ A$:A=VAL("&H"+A$):VPOKE 0,A:PRINT VPEEK(0):END\n20 DATA 0F',/\b15\b/],
 ['MOD value', '10 I=1:VPOKE &H1800+I,I MOD 2:PRINT VPEEK(&H1801):END',/\b1\b/],
 ['trailing colon', '10 VPOKE 0,1:\n20 PRINT VPEEK(0):END',/\b1\b/],
 ['conditional ELSE', '10 TD=0:TU=1:IF TD>0 THEN VPOKE &H1800,33+TD:VPOKE &H1801,33+TU ELSE VPOKE &H1800,33+TU\n20 PRINT VPEEK(&H1800):END',/\b34\b/],
]) test(label,()=>{const out=execute(source);assert.doesNotMatch(out,/ERROR/);assert.match(out,expected);});
test('corpus DEFINT READ VAL and VPOKE loop',()=>{
 const out=execute('100 COLOR 15,1,1\n110 SCREEN 2,2,0\n120 DEFINT A-Z\n130 X=96\n140 FOR I=0 TO 31\n150 READ A$:A=VAL("&H"+A$)\n160 VPOKE I,A\n170 VPOKE &H2000+I,&HF0\n180 VPOKE &H3800+I,A\n190 NEXT I\n195 PRINT VPEEK(0):END\n1060 DATA 01,01,01,03,03,02,06,07,0F,0E,1C,3C,7E,F7,E3,C1\n1080 DATA 00,00,00,80,80,80,C0,C0,E0,E0,70,78,FC,DE,8E,06');
 assert.doesNotMatch(out,/ERROR/);assert.match(out,/\b1\b/);
});
