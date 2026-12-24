import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

test('RENUM renumbers a restricted program and rewrites a GOTO',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 PRINT "A"\n20 GOTO 40\n40 END');
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 PRINT "A"\n110 GOTO 120\n120 END\n');
});

test('RENUM rejects unclassified statements without mutation',()=>{
 for(const source of ['10 A=ABS(1)\n20 END','10 PRINT "A":PSET(1,1)\n20 END']){
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText(source);const before=m.saveText();
  assert.throws(()=>m.processLine('RENUM 100'));
  assert.equal(m.saveText(),before);
 }
});

test('RENUM warns about missing GOTO targets and preserves the reference',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 GOTO 99\n20 GOTO 30\n30 END');m.clearOutput();
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 GOTO 99\n110 GOTO 120\n120 END\n');
 assert.match(m.getOutput(),/Undefined line 99 in 10/);
});

test('RENUM reports missing IF and ON targets without changing them',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 IF A THEN 88 ELSE 99\n20 ON A GOTO 77,30\n30 END');m.clearOutput();
 m.processLine('RENUM 100');
 assert.equal(m.saveText(),'100 IF A THEN 88 ELSE 99\n110 ON A GOTO 77,120\n120 END\n');
 for(const message of ['Undefined line 88 in 10','Undefined line 99 in 10','Undefined line 77 in 20'])assert.ok(m.getOutput().includes(message));
});

test('RENUM supports scalar numeric assignments with arithmetic before a branch',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 A=1\n20 LET B%=(A+2)*3\n30 IF B%>1 THEN 50\n40 PRINT "VALUE";B%\n50 END');
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 A=1\n110 LET B%=(A+2)*3\n120 IF B%>1 THEN 140\n130 PRINT "VALUE";B%\n140 END\n');
});

test('RENUM supports DATA and numeric FOR/NEXT without rewriting data values',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 FOR I=1 TO 2 STEP 1\n20 DATA 1,"A:B",30\n30 NEXT I\n40 GOTO 10');
 m.processLine('RENUM 100');
 assert.equal(m.saveText(),'100 FOR I=1 TO 2 STEP 1\n110 DATA 1,"A:B",30\n120 NEXT I\n130 GOTO 100\n');
});

test('RENUM rejects an unknown statement after DATA before any change',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 DATA 1:PSET(1,2)\n20 END');const before=m.saveText();
 assert.throws(()=>m.processLine('RENUM 100'));assert.equal(m.saveText(),before);
});

test('RENUM handles compound statements while preserving DATA, REM and quoted colons',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 A=1:FOR I=1 TO 2:PRINT "A:B";I\n20 DATA 1,"X:Y",20:GOTO 40\n30 REM GOTO 20:RESTORE 40\n40 NEXT I:END');
 m.processLine('RENUM 100');
 assert.equal(m.saveText(),'100 A=1:FOR I=1 TO 2:PRINT "A:B";I\n110 DATA 1,"X:Y",20:GOTO 130\n120 REM GOTO 20:RESTORE 40\n130 NEXT I:END\n');
});

test('RENUM reports a missing reference after a preceding statement',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 A=1:GOTO 99\n20 END');m.clearOutput();
 m.processLine('RENUM 100');
 assert.equal(m.saveText(),'100 A=1:GOTO 99\n110 END\n');assert.match(m.getOutput(),/Undefined line 99 in 10/);
});

test('RENUM refuses moving live variables when program size changes',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 GOTO 20\n20 END');
 m.processLine('A=1');const before=m.saveText();
 assert.throws(()=>m.processLine('RENUM 100'));
 assert.equal(m.saveText(),before);
});

test('RENUM preserves live numeric scalar address when program size is unchanged',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 PRINT A\n20 GOTO 10');m.processLine('A=123');
 const address=m.state.B.ARYTAB;m.processLine('RENUM 30');assert.equal(m.state.B.ARYTAB,address);
 m.processLine('POKE &HC100,A');assert.equal(m.state.MEM[0xc100],123);assert.match(m.saveText(),/40 GOTO 30/);
});

test('RENUM accepts NOT, power, AND and OR in a simple expression',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 A=NOT 2^3 AND 7 OR 1\n20 GOTO 10');
 m.processLine('RENUM 100');assert.match(m.saveText(),/110 GOTO 100/);
});

test('RENUM preserves a live numeric array when program size is unchanged',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 PRINT 1\n20 GOTO 10');
 m.processLine('DIM A(2)');m.processLine('A(1)=123');const bounds=[m.state.B.ARYTAB,m.state.B.STREND];
 m.processLine('RENUM 30');assert.deepEqual([m.state.B.ARYTAB,m.state.B.STREND],bounds);
 m.processLine('POKE &HC100,A(1)');assert.equal(m.state.MEM[0xc100],123);assert.match(m.saveText(),/40 GOTO 30/);
});

test('RENUM preserves live strings and arrays without changing their addresses',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 PRINT 1\n20 GOTO 10');
 m.processLine('A=123:B$="AB":DIM C(2):C(1)=45');const bounds=[m.state.B.ARYTAB,m.state.B.STREND,m.state.B.FRETOP];
 m.processLine('RENUM 30');assert.deepEqual([m.state.B.ARYTAB,m.state.B.STREND,m.state.B.FRETOP],bounds);
 m.processLine('POKE &HC100,A:POKE &HC101,LEN(B$):POKE &HC102,ASC(B$):POKE &HC103,C(1)');
 assert.deepEqual([...m.state.MEM.slice(0xc100,0xc104)],[123,2,65,45]);
});

test('RENUM remaps an inactive DEF FN when its source line is unchanged',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 DEF FNF(X)=X+1\n20 END');m.run();
 // Explicitly remove the saved CONT location; active execution stays unsupported.
 m.state.B.OLDTXT=0;m.processLine('RENUM 30');m.processLine('POKE &HC100,FNF(2)');
 assert.equal(m.state.MEM[0xc100],3);assert.equal(m.services.def_get_definition(70,0).line,30);
});

test('RENUM rewrites literal IF/THEN/ELSE and ON GOTO targets',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 IF 1 THEN 30 ELSE 40\n20 ON 2 GOTO 30,40\n30 END\n40 END');
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 IF 1 THEN 120 ELSE 130\n110 ON 2 GOTO 120,130\n120 END\n130 END\n');
});

test('RENUM rewrites literal targets after a simple numeric comparison',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 IF A=1 THEN 30 ELSE 40\n20 IF B%<>2 THEN 40\n30 END\n40 END');
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 IF A=1 THEN 120 ELSE 130\n110 IF B%<>2 THEN 130\n120 END\n130 END\n');
});

test('RENUM rejects unclassified function operands without mutation',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 IF A=ABS(2) THEN 20\n20 END');const before=m.saveText();
 assert.throws(()=>m.processLine('RENUM 100'));assert.equal(m.saveText(),before);
});

test('RENUM rewrites literal ON GOSUB targets',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 ON 1 GOSUB 30,40\n20 END\n30 RETURN\n40 RETURN');
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 ON 1 GOSUB 120,130\n110 END\n120 RETURN\n130 RETURN\n');
});

test('RENUM refuses unclassified IF and ON expressions before mutation',()=>{
 for(const source of ['10 IF ABS(X) THEN 20\n20 END','10 ON X(1) GOTO 20\n20 END']){
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText(source);const before=m.saveText();
  assert.throws(()=>m.processLine('RENUM 100'));assert.equal(m.saveText(),before);
 }
});

test('RENUM rewrites targets after arithmetic IF and ON expressions',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 IF (A+1)*2>=B THEN 30 ELSE 40\n20 ON X+1 GOTO 30,40\n30 END\n40 END');
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 IF (A+1)*2>=B THEN 120 ELSE 130\n110 ON X+1 GOTO 120,130\n120 END\n130 END\n');
});

test('RENUM rewrites variable selectors and RESTORE/RUN/RESUME line references',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('10 IF A THEN 40 ELSE 50\n20 ON B% GOSUB 40,50\n30 RESTORE 40\n40 RUN 50\n50 RESUME 40\n60 RESUME 0');
 m.processLine('RENUM 100,10,10');
 assert.equal(m.saveText(),'100 IF A THEN 130 ELSE 140\n110 ON B% GOSUB 130,140\n120 RESTORE 130\n130 RUN 140\n140 RESUME 130\n150 RESUME 0\n');
});

test('RENUM warns about missing extended references and preserves them',()=>{
 for(const statement of ['RESTORE 99','RUN 99','RESUME 99']){
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 ${statement}\n20 END`);m.clearOutput();
  m.processLine('RENUM 100');assert.equal(m.saveText(),`100 ${statement}\n110 END\n`);
  assert.match(m.getOutput(),/Undefined line 99 in 10/);
 }
});

test('RENUM preserves RESUME 0 but rewrites RUN 0 when line zero exists',()=>{
 const m=createMachine({dialect:'msx'});m.initialize();
 m.loadText('0 END\n10 RESUME 0\n20 RUN 0');m.processLine('RENUM 100');
 assert.equal(m.saveText(),'100 END\n110 RESUME 0\n120 RUN 100\n');
});
