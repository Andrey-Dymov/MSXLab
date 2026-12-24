import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

// Expected output was checked against BASIC-M6502-CPORT revision 708a87e.
test('runs control flow, DATA, strings and memory as the C reference',()=>{
 const cases=[
  ['10 FOR I=1 TO 3\n20 PRINT I\n30 NEXT I\n40 END\n',' 1 \r\n 2 \r\n 3 \r\n'],
  ['10 DATA 42,"HELLO"\n20 READ A,A$\n30 PRINT A,A$\n40 END\n',' 42           HELLO\r\n'],
  ['10 GOSUB 100\n20 PRINT "DONE"\n30 END\n100 PRINT "SUB"\n110 RETURN\n','SUB\r\nDONE\r\n'],
  ['10 X=2\n20 IF X=2 THEN 40\n30 PRINT "BAD"\n40 PRINT "OK"\n50 END\n','OK\r\n'],
  ['10 ON 2 GOTO 100,200\n100 PRINT "A"\n110 END\n200 PRINT "B"\n210 END\n','B\r\n'],
  ['10 POKE 12000,17\n20 PRINT PEEK(12000)\n30 END\n',' 17 \r\n'],
 ];
 for (const [source,output] of cases){const m=createMachine();m.initialize();m.clearOutput();m.loadText(source);m.run();assert.equal(m.getOutput(),output,source);}
});
test('file channels and INPUT# work through the actual I/O bridge',()=>{
 const files=new Map();const m=createMachine({openChannel(path,mode){if(mode==='rb'&&!files.has(path))return null;if(mode==='wb')files.set(path,[]);const data=files.get(path);let pos=mode==='ab'?data.length:0;return{read(){return pos<data.length?data[pos++]:-1},write(byte){data[pos++]=byte;return true},close(){}}}});
 const source='10 OPEN 1,"records.txt","OUTPUT"\n20 PRINT#1,"ALPHA";",";42\n30 CLOSE 1\n40 OPEN 1,"records.txt"\n50 INPUT#1,A$,N\n60 CLOSE 1\n70 PRINT A$,N\n80 END\n';
 m.initialize();m.clearOutput();m.loadText(source);m.run();
 assert.equal(m.getOutput(),'ALPHA          42 \r\n');assert.equal(String.fromCharCode(...files.get('records.txt')),'ALPHA, 42 \r\n');
});
test('INPUT uses host line and saves typed values',()=>{
 const m=createMachine({readLine:()=> 'HELLO,42'});m.initialize();m.clearOutput();m.loadText('10 INPUT "NAME";A$,N\n20 PRINT A$,N\n30 END\n');m.run();assert.equal(m.getOutput(),'NAME? HELLO    42 \r\n');
});
test('SAVE and LOAD use host files and reproduce C canonical BASIC text',()=>{
 const files=new Map();const m=createMachine({readFile:path=>files.get(path),writeFile:(path,source)=>{files.set(path,source);return true}});m.initialize();m.clearOutput();
 for (const command of ['10 PRINT "HELLO"','20 END','SAVE "saved.bas"','NEW','LOAD "saved.bas"','LIST']) {m.processLine(command);m.ready();}
 assert.equal(files.get('saved.bas'),'10 PRINT "HELLO"\n20 END\n');
 assert.match(m.getOutput(),/LOADED\r\nOK\r\n\r\n10 PRINT "HELLO"\r\n20 END\r\nOK\r\n$/);
});
