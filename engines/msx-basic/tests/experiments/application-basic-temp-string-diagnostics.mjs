// Standalone probe for string temporary exhaustion; intentionally outside default suite.
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const src of [
 '10 A$="map_"+CHR$(49)+"_"+CHR$(50)+".scr":PRINT A$:END',
 '10 FOR I=1 TO 100:A$="map_"+CHR$(49):NEXT I:PRINT A$:END',
 '10 FOR I=1 TO 100:A$="map_"+CHR$(49)+"_"+CHR$(50)+".scr":NEXT I:PRINT A$:END',
]) {const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();m.loadText(src);try{m.run({maxStatements:1000});console.log(JSON.stringify({src,result:m.getOutput()}));}catch(e){console.log(JSON.stringify({src,error:String(e),output:m.getOutput()}));}}
