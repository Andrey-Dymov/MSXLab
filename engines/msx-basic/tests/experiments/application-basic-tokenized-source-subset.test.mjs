import test from 'node:test';
import assert from 'node:assert/strict';
import {parseMsxSourceSubset, writeMsxSourceSubset} from '../../src/experiments/application-basic/tokenized-source-subset.mjs';
import {parseTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container.mjs';
import {decodeMsxTokenizedLine} from '../../src/experiments/application-basic/msx-tokenized-line.mjs';

test('encodes a narrow, explicit source subset', () => {
  const bytes = writeMsxSourceSubset('10 PRINT "X"\n20 REM note\n30 GOTO 10\n40 END');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['PRINT "X"','REM note','GOTO 10','END']);
});

test('rejects statements outside the implemented subset', () => {
  for (const source of ['10 PRINT A,,B', '10 IF A THEN 20:END', '10 GOTO A', 'PRINT "X"']) {
    assert.throws(() => parseMsxSourceSubset(source), SyntaxError);
  }
});

test('encodes safe compound lines and keeps colons inside strings', () => {
  const bytes = writeMsxSourceSubset('10 A=1:PRINT "A:B":END');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'A=1:PRINT "A:B":END');
  for (const source of ['10 A=1:IF B THEN 30', '10 A=1:REM X', '10 DATA 1:PRINT 2', '10 A=1::END']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes only the supported scalar PRINT expression grammar', () => {
  const bytes = writeMsxSourceSubset('10 PRINT (A%+2)*3 AND 15');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT (A%+2)*3 AND 15');
  for (const source of ['10 PRINT A+', '10 PRINT (A', '10 PRINT A()', '10 PRINT A><1', '10 PRINT A,,B']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes compound comparisons as two operator tokens', () => {
  const bytes = writeMsxSourceSubset('10 PRINT A<=2,B>=3,C<>4');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT A<=2,B>=3,C<>4');
});

test('encodes bounded hexadecimal and octal expression constants', () => {
  const bytes = writeMsxSourceSubset('10 PRINT &HFF,&O377');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT &HFF,&O377');
  for (const source of ['10 PRINT &H10000', '10 PRINT &O8', '10 PRINT &HFG', '10 PRINT &B101']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes limited IF expressions followed by a literal line', () => {
  const bytes = writeMsxSourceSubset('10 IF A>=2 THEN 100\n20 IF LEN(A$)=0 THEN 10');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['IF A>=2 THEN 100', 'IF LEN(A$)=0 THEN 10']);
  for (const source of ['10 IF A THEN IF B THEN 20', '10 IF A THEN X', '10 IF A THEN 20 ELSE 30']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes IF THEN GOTO with literal target', () => {
  const bytes = writeMsxSourceSubset('10 IF A>0 THEN GOTO 200');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'IF A>0 THEN GOTO 200');
  assert.throws(() => parseMsxSourceSubset('10 IF A THEN GOTO X'));
});

test('encodes NEXT with a restricted variable list', () => {
  const bytes = writeMsxSourceSubset('10 NEXT I,J%');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'NEXT I,J%');
  for (const source of ['10 NEXT I,,J', '10 NEXT A(1)', '10 NEXT I$']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes INPUT scalar variable lists without a prompt', () => {
  const bytes = writeMsxSourceSubset('10 INPUT A,B$');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'INPUT A,B$');
  for (const source of ['10 INPUT A,,B', '10 INPUT A(1)', '10 INPUT "?";A(1)', '10 INPUT #A,A']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes INPUT with literal prompt and scalar names', () => {
  const bytes = writeMsxSourceSubset('10 INPUT "NAME";A$\n20 INPUT "VALUES",A,B');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['INPUT "NAME";A$', 'INPUT "VALUES",A,B']);
  for (const source of ['10 INPUT A$;B', '10 INPUT "X";A(1)', '10 INPUT "X";']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted POINT and VDP expressions', () => {
  const bytes = writeMsxSourceSubset('10 PRINT POINT(X,Y),VDP(1)');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT POINT(X,Y),VDP(1)');
  for (const source of ['10 PRINT POINT(1)', '10 PRINT POINT STEP(1,2)', '10 PRINT VDP(1,2)']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted VDP register assignment', () => {
  const bytes = writeMsxSourceSubset('10 VDP(1)=A+2');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'VDP(1)=A+2');
  for (const source of ['10 VDP()=1', '10 VDP(1,2)=3', '10 VDP((1))=3']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes a restricted PRINT list including separators inside strings', () => {
  const bytes = writeMsxSourceSubset('10 PRINT A,"X,Y";(B+2);');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT A,"X,Y";(B+2);');
});

test('encodes nested supported single-argument functions', () => {
  const bytes = writeMsxSourceSubset('10 PRINT LEN(STR$(ABS(A)))');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT LEN(STR$(ABS(A)))');
  for (const source of ['10 PRINT ABS A', '10 PRINT ABS()', '10 PRINT LEFT$(A$)', '10 PRINT A()']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes supported multi-argument string functions', () => {
  const bytes = writeMsxSourceSubset('10 PRINT LEFT$(A$,2);MID$(B$,1,3)');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT LEFT$(A$,2);MID$(B$,1,3)');
  for (const source of ['10 PRINT MID$(A$)', '10 PRINT MID$(A$,1,2,3)', '10 PRINT LEFT$(A$,)']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes INSTR and STRING$ with supported argument counts', () => {
  const bytes = writeMsxSourceSubset('10 PRINT INSTR(1,A$,B$);STRING$(3,65)');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT INSTR(1,A$,B$);STRING$(3,65)');
  for (const source of ['10 PRINT INSTR(A$)', '10 PRINT STRING$(1)', '10 PRINT STRING$(1,2,3)']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes additional unary functions in expression context', () => {
  const bytes = writeMsxSourceSubset('10 PRINT STICK(0),EOF(1),HEX$(255),CVI(A$)');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT STICK(0),EOF(1),HEX$(255),CVI(A$)');
  for (const source of ['10 PRINT STICK()', '10 PRINT EOF(1,2)', '10 PRINT CVI A$']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes DATA literally and a single nonnegative integer for PRINT', () => {
  const bytes = writeMsxSourceSubset('10 DATA 1,"A:B",3\n20 PRINT 256');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['DATA 1,"A:B",3', 'PRINT 256']);
  assert.throws(() => writeMsxSourceSubset('10 PRINT 32768'), RangeError);
  assert.throws(() => writeMsxSourceSubset('10 DATA 1:PRINT 2'), SyntaxError);
});

test('encodes simple control statements and literal target lines', () => {
  const bytes = writeMsxSourceSubset('10 GOSUB 100\n20 RESTORE 50\n30 RUN 100\n40 RETURN\n50 STOP\n60 CLS\n70 CONT\n80 NEXT\n90 RESTORE\n100 RUN');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['GOSUB 100', 'RESTORE 50', 'RUN 100', 'RETURN', 'STOP', 'CLS', 'CONT', 'NEXT', 'RESTORE', 'RUN']);
  assert.throws(() => writeMsxSourceSubset('10 GOSUB 65530'), RangeError);
  assert.throws(() => parseMsxSourceSubset('10 RUN "FILE.BAS"'), SyntaxError);
});

test('encodes restricted scalar assignments without parsing expressions', () => {
  const bytes = writeMsxSourceSubset('10 LET A%=256\n20 B$="TEXT"\n30 C=0');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['LET A%=256', 'B$="TEXT"', 'C=0']);
  assert.throws(() => parseMsxSourceSubset('10 A=1+'), SyntaxError);
  assert.throws(() => parseMsxSourceSubset('10 A$=2'), SyntaxError);
});

test('encodes scalar assignment expressions under the restricted grammar', () => {
  const bytes = writeMsxSourceSubset('10 A=(B+2)*3\n20 LET S$=A$+"X"');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['A=(B+2)*3', 'LET S$=A$+"X"']);
  for (const source of ['10 A=F()', '10 A=1,2', '10 A=1+', '10 A=1.5']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes one- and two-dimensional array reads in expressions', () => {
  const bytes = writeMsxSourceSubset('10 PRINT A(1),B$(I,J+1)');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT A(1),B$(I,J+1)');
  for (const source of ['10 PRINT A()', '10 PRINT A(1,2,3)', '10 PRINT 1(2)']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted assignments to array elements', () => {
  const bytes = writeMsxSourceSubset('10 A(I)=2\n20 LET B$(I,J)="X"');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['A(I)=2', 'LET B$(I,J)="X"']);
  for (const source of ['10 A()=1', '10 A(1,2,3)=1', '10 A((I))=1', '10 A(I)+B(I)=1']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes a single DIM with one or two integer bounds', () => {
  const bytes = writeMsxSourceSubset('10 DIM A(10)\n20 DIM B$(2,3)');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['DIM A(10)', 'DIM B$(2,3)']);
  for (const source of ['10 DIM A()', '10 DIM A(1,2,3)', '10 DIM A(N)', '10 DIM A(1),']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes a restricted DIM list', () => {
  const bytes = writeMsxSourceSubset('10 DIM A(1),B$(2,3)');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'DIM A(1),B$(2,3)');
  for (const source of ['10 DIM A(1),B(N)', '10 DIM A(1),,B(2)', '10 DIM A(1),B(2),']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes READ of scalar variable lists', () => {
  const bytes = writeMsxSourceSubset('10 READ A,B$,C%');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'READ A,B$,C%');
  for (const source of ['10 READ A()', '10 READ A,,B', '10 READ A(1)', '10 READ A+1']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes empty PRINT and restricted LPRINT forms', () => {
  const bytes = writeMsxSourceSubset('10 PRINT\n20 LPRINT\n30 LPRINT "X",A+1;');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['PRINT', 'LPRINT', 'LPRINT "X",A+1;']);
  assert.throws(() => parseMsxSourceSubset('10 LPRINT A,,B'));
});

test('encodes single-expression SCREEN, WIDTH, and COLOR', () => {
  const bytes = writeMsxSourceSubset('10 SCREEN 2\n20 WIDTH 40\n30 COLOR A+1');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['SCREEN 2', 'WIDTH 40', 'COLOR A+1']);
  for (const source of ['10 SCREEN 2,,1', '10 COLOR 1,2,3,4', '10 WIDTH']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted SCREEN and COLOR argument lists', () => {
  const bytes = writeMsxSourceSubset('10 SCREEN 2,1\n20 COLOR 15,4,4');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['SCREEN 2,1', 'COLOR 15,4,4']);
  for (const source of ['10 COLOR ,,,', '10 SCREEN 1,2,3', '10 WIDTH 40,80']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes omitted SCREEN and COLOR arguments', () => {
  const bytes = writeMsxSourceSubset('10 SCREEN ,1\n20 COLOR 1,,3');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['SCREEN ,1', 'COLOR 1,,3']);
  assert.throws(() => parseMsxSourceSubset('10 WIDTH ,40'));
});

test('encodes restricted sequential OPEN statements', () => {
  const bytes = writeMsxSourceSubset('10 OPEN "X.TXT" FOR INPUT AS #1\n20 OPEN "Y.TXT" FOR OUTPUT AS #2\n30 OPEN "Z.TXT" FOR APPEND AS #3');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['OPEN "X.TXT" FOR INPUT AS #1','OPEN "Y.TXT" FOR OUTPUT AS #2','OPEN "Z.TXT" FOR APPEND AS #3']);
  for (const source of ['10 OPEN A$ FOR INPUT AS #1', '10 OPEN "X" FOR RANDOM AS #1', '10 OPEN "X" FOR INPUT AS #A']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes CLOSE and lists of literal channels', () => {
  const bytes = writeMsxSourceSubset('10 CLOSE\n20 CLOSE #1,#2');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['CLOSE','CLOSE #1,#2']);
  for (const source of ['10 CLOSE #A', '10 CLOSE #1,,#2']) assert.throws(() => parseMsxSourceSubset(source));
  assert.throws(() => parseMsxSourceSubset('10 CLOSE #256'), RangeError);
});

test('encodes restricted INPUT# and LINE INPUT# forms', () => {
  const bytes = writeMsxSourceSubset('10 INPUT #1,A,B$\n20 LINE INPUT #2,S$');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['INPUT #1,A,B$', 'LINE INPUT #2,S$']);
  for (const source of ['10 INPUT #A,B', '10 INPUT #1,A(2)', '10 LINE INPUT #1,A', '10 LINE INPUT #1,A$,B$']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted PRINT# lists', () => {
  const bytes = writeMsxSourceSubset('10 PRINT #1,A,"X";');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT #1,A,"X";');
  for (const source of ['10 PRINT #A,X', '10 PRINT #1,', '10 PRINT #1,A,,B']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes console LINE INPUT with optional literal prompt', () => {
  const bytes = writeMsxSourceSubset('10 LINE INPUT A$\n20 LINE INPUT "NAME";B$');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['LINE INPUT A$','LINE INPUT "NAME";B$']);
  for (const source of ['10 LINE INPUT A', '10 LINE INPUT A$,B$', '10 LINE INPUT "X",A$']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes simple KEY mode statements', () => {
  const bytes = writeMsxSourceSubset('10 KEY ON\n20 KEY OFF\n30 KEY STOP');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['KEY ON','KEY OFF','KEY STOP']);
  for (const source of ['10 KEY 1 ON', '10 KEY UNKNOWN']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted LOAD SAVE and MERGE statements', () => {
  const bytes = writeMsxSourceSubset('10 LOAD "A.BAS",R\n20 SAVE "B.BAS",A\n30 MERGE "C.BAS"');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['LOAD "A.BAS",R', 'SAVE "B.BAS",A', 'MERGE "C.BAS"']);
  for (const source of ['10 LOAD A$', '10 LOAD "X",A', '10 SAVE "X",R', '10 MERGE "X",A']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted directory and rename commands', () => {
  const bytes = writeMsxSourceSubset('10 FILES\n20 LFILES "*.BAS"\n30 KILL "A.TXT"\n40 NAME "A.TXT" AS "B.TXT"');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['FILES', 'LFILES "*.BAS"', 'KILL "A.TXT"', 'NAME "A.TXT" AS "B.TXT"']);
  for (const source of ['10 KILL A$', '10 FILES A$', '10 NAME A$ AS B$']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted BLOAD source syntax', () => {
  const bytes = writeMsxSourceSubset('10 BLOAD "X.BIN"\n20 BLOAD "X.SC2",S\n30 BLOAD "X.BIN",R');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['BLOAD "X.BIN"','BLOAD "X.SC2",S','BLOAD "X.BIN",R']);
  for (const source of ['10 BLOAD A$', '10 BLOAD "X",A', '10 BLOAD "X",X']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes BLOAD with a literal offset', () => {
  const bytes = writeMsxSourceSubset('10 BLOAD "X.BIN",100\n20 BLOAD "X.SC2",200,S');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['BLOAD "X.BIN",100','BLOAD "X.SC2",200,S']);
  assert.throws(() => parseMsxSourceSubset('10 BLOAD "X",32768'), RangeError);
});

test('encodes radix addresses for BLOAD and BSAVE', () => {
  const bytes = writeMsxSourceSubset('10 BLOAD "X",&H8000\n20 BSAVE "Y",&H8000,&HFFFF,&O77');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['BLOAD "X",&H8000','BSAVE "Y",&H8000,&HFFFF,&O77']);
  for (const source of ['10 BLOAD "X",&O8', '10 BSAVE "X",&H10000,1']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted BSAVE source syntax', () => {
  const bytes = writeMsxSourceSubset('10 BSAVE "X.BIN",0,255\n20 BSAVE "X.SC2",0,100,S\n30 BSAVE "X.BIN",0,2,1');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['BSAVE "X.BIN",0,255','BSAVE "X.SC2",0,100,S','BSAVE "X.BIN",0,2,1']);
  for (const source of ['10 BSAVE A$,0,1', '10 BSAVE "X",A,1', '10 BSAVE "X",0,1,2,3']) assert.throws(() => parseMsxSourceSubset(source));
  assert.throws(() => parseMsxSourceSubset('10 BSAVE "X",0,32768'), RangeError);
});

test('encodes ON GOTO and GOSUB lists with literal targets', () => {
  const bytes = writeMsxSourceSubset('10 ON I+1 GOTO 100,200\n20 ON I GOSUB 300,400');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['ON I+1 GOTO 100,200', 'ON I GOSUB 300,400']);
  for (const source of ['10 ON I GOTO 100,,200', '10 ON I GOSUB 100,X', '10 ON KEY GOSUB 100']) assert.throws(() => parseMsxSourceSubset(source));
  assert.throws(() => writeMsxSourceSubset('10 ON I GOTO 65530'), RangeError);
});

test('encodes ON ERROR and restricted RESUME forms', () => {
  const bytes = writeMsxSourceSubset('10 ON ERROR GOTO 100\n20 RESUME NEXT\n30 RESUME 40\n40 RESUME\n50 ON ERROR GOTO 0');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['ON ERROR GOTO 100','RESUME NEXT','RESUME 40','RESUME','ON ERROR GOTO 0']);
  for (const source of ['10 ON ERROR GOTO A', '10 RESUME A']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted ERASE and scalar SWAP', () => {
  const bytes = writeMsxSourceSubset('10 ERASE A,B$\n20 SWAP X,Y');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['ERASE A,B$', 'SWAP X,Y']);
  for (const source of ['10 ERASE A()', '10 ERASE A,,B', '10 SWAP A(1),B', '10 SWAP A,B,C']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes type declaration letter ranges', () => {
  const bytes = writeMsxSourceSubset('10 DEFINT A-C,X\n20 DEFSTR S\n30 DEFSNG D-F\n40 DEFDBL Z');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['DEFINT A-C,X', 'DEFSTR S', 'DEFSNG D-F', 'DEFDBL Z']);
  for (const source of ['10 DEFINT AB', '10 DEFSTR A-', '10 DEFDBL A,,B']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted POKE and VPOKE statements', () => {
  const bytes = writeMsxSourceSubset('10 POKE 100,255\n20 VPOKE A,B%');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['POKE 100,255', 'VPOKE A,B%']);
  for (const source of ['10 POKE A+,2', '10 VPOKE 1', '10 POKE 1,2,3']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes restricted expressions in both POKE arguments', () => {
  const bytes = writeMsxSourceSubset('10 POKE A+1,VPEEK(B)');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'POKE A+1,VPEEK(B)');
  for (const source of ['10 POKE 1,', '10 VPOKE ,2']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes two-argument LOCATE and OUT', () => {
  const bytes = writeMsxSourceSubset('10 LOCATE X,Y\n20 OUT 1,2');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['LOCATE X,Y', 'OUT 1,2']);
  for (const source of ['10 LOCATE X', '10 OUT 1,', '10 OUT 1,2,3']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes supported argumentless expression keywords', () => {
  const bytes = writeMsxSourceSubset('10 PRINT INKEY$,ERR,ERL,CSRLIN,TIME');
  assert.equal(decodeMsxTokenizedLine(parseTokenizedContainer(bytes).lines[0].body), 'PRINT INKEY$,ERR,ERL,CSRLIN,TIME');
  assert.throws(() => parseMsxSourceSubset('10 PRINT INKEY$(1)'));
});

test('encodes TIME assignment and ERROR expression', () => {
  const bytes = writeMsxSourceSubset('10 TIME=0\n20 ERROR A+1');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['TIME=0', 'ERROR A+1']);
  for (const source of ['10 TIME=', '10 ERROR A,1']) assert.throws(() => parseMsxSourceSubset(source));
});

test('encodes FOR with literal nonnegative bounds and optional step', () => {
  const bytes = writeMsxSourceSubset('10 FOR I=1 TO 10\n20 FOR J%=0 TO 256 STEP 2\n30 NEXT J%');
  assert.deepEqual(parseTokenizedContainer(bytes).lines.map(line => decodeMsxTokenizedLine(line.body)), ['FOR I=1 TO 10', 'FOR J%=0 TO 256 STEP 2', 'NEXT J%']);
  assert.throws(() => parseMsxSourceSubset('10 FOR I=1 TO N'), SyntaxError);
  assert.throws(() => parseMsxSourceSubset('10 FOR I=1 TO 2 STEP -1.5'), SyntaxError);
});
