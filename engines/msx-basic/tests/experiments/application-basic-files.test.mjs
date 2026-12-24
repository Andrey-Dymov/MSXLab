import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {encodeMsxText} from '../../src/experiments/application-basic/msx-encoding.mjs';

test('INPUT# reads successive numeric values separated by commas, spaces, and lines', () => {
  for(const input of ['10,20,30\r\n','10 20 30\r\n','10\r\n20\r\n30\r\n']) {
    const files=createBrowserFiles();files.writeFile('T.DAT',input);
    const source='10 OPEN "T.DAT" FOR INPUT AS #1\n20 INPUT #1,A:INPUT #1,B:INPUT #1,C\n30 PRINT A;B;C\n40 CLOSE #1:END';
    assert.equal(runApplicationBasic(source,files),' 10  20  30 \n');
  }
});

test('INPUT# accepts multiple targets and closing resets the file cursor', () => {
  const files=createBrowserFiles();files.writeFile('T.DAT','10,20,30\r\n');
  const source='10 OPEN "T.DAT" FOR INPUT AS #1\n20 INPUT #1,A,B:CLOSE #1\n30 OPEN "T.DAT" FOR INPUT AS #1:INPUT #1,C\n40 PRINT A;B;C:CLOSE #1:END';
  assert.equal(runApplicationBasic(source,files),' 10  20  10 \n');
});

test('INPUT# quoted and empty fields preserve subsequent LINE INPUT# and EOF', () => {
  for(const [input,expected] of [['"HI, X",TAIL\r\nNEXT\r\n','[HI, X][TAIL][NEXT]\n'],['A,,B\r\nNEXT\r\n','[A][][B]\n']]) {
    const files=createBrowserFiles();files.writeFile('T.DAT',input);
    const source='10 OPEN "T.DAT" FOR INPUT AS #1\n20 INPUT #1,A$,B$:LINE INPUT #1,C$\n30 PRINT "[";A$;"][";B$;"][";C$;"]"\n40 CLOSE #1:END';
    assert.equal(runApplicationBasic(source,files),expected);
  }
});

test('INPUT# reads quoted commas and empty strings together with numbers', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','"A,B",17\r\n"",23\r\n');
  const source='10 OPEN "LEVEL.DAT" FOR INPUT AS #1\n20 INPUT #1,A$,A:INPUT #1,B$,B\n30 PRINT LEN(A$);A;LEN(B$);B;EOF(1):END';
  assert.equal(runApplicationBasic(source,files),' 3  17  0  23 -1 \n');
});

test('INPUT# accepts octal alongside binary and hexadecimal values', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','&O17,&O377,&B1010,&HFF\r\n');
  const source='10 OPEN "LEVEL.DAT" FOR INPUT AS #1\n20 INPUT #1,A:INPUT #1,B:INPUT #1,C:INPUT #1,D\n30 PRINT A;B;C;D;EOF(1):END';
  assert.equal(runApplicationBasic(source,files),' 15  255  10  255 -1 \n');
});

test('INPUT# reports overflow for an octal value above 16 bits', () => {
  const files=createBrowserFiles();files.writeFile('T.DAT','&O200000\r\n');
  const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A:END\n100 PRINT "ERROR";ERR;ERL:END';
  assert.equal(runApplicationBasic(source,files),'ERROR 6  30 \n');
});

test('INPUT# reports overflow for hex and binary values above 16 bits', () => {
  for(const literal of ['&H10000','&B10000000000000000']){
    const files=createBrowserFiles();files.writeFile('T.DAT',literal+'\r\n');
    const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A:END\n100 PRINT "ERROR";ERR;ERL:END';
    assert.equal(runApplicationBasic(source,files),'ERROR 6  30 \n');
  }
});

test('INPUT# reads an unclosed quoted field to physical end of file', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','"HELLO\r\nNEXT\r\n');
  const source='10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1\n30 INPUT #1,A$:PRINT LEN(A$);EOF(1)\n40 INPUT #1,B$:END\n100 PRINT ERR;ERL:END';
  assert.equal(runApplicationBasic(source,files),' 13 -1 \n 55  40 \n');
});

test('INPUT# ends an unclosed quoted field at the DOS EOF marker', () => {
  const files=createBrowserFiles();files.importFile('LEVEL.DAT',Uint8Array.of(34,65,66,26,67,68));
  const source='10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1\n30 INPUT #1,A$:PRINT LEN(A$);EOF(1)\n40 INPUT #1,B$:END\n100 PRINT ERR;ERL;EOF(1):END';
  assert.equal(runApplicationBasic(source,files),' 2 -1 \n 55  40 -1 \n');
});

test('INPUT# preserves colon in unquoted file string data', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','A:FILE.TXT\r\nNEXT\r\n');
  const source='10 OPEN "LEVEL.DAT" FOR INPUT AS #1\n20 INPUT #1,A$:INPUT #1,B$\n30 PRINT LEN(A$);ASC(MID$(A$,2,1));LEN(B$):END';
  assert.equal(runApplicationBasic(source,files),' 10  58  4 \n');
});

test('INPUT# reports out of string space on oversized field', () => {
  for(const length of [240,255]){
    const files=createBrowserFiles();files.writeFile('T.DAT','A'.repeat(length)+'\r\n');
    const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A$:END\n100 PRINT ERR;ERL:END';
    assert.equal(runApplicationBasic(source,files),' 14  30 \n');
  }
});

test('string INPUT# returns an empty field for an empty line', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','\r\nNEXT\r\n');
  const source='10 OPEN "LEVEL.DAT" FOR INPUT AS #1\n20 INPUT #1,A$:PRINT LEN(A$);EOF(1)\n30 INPUT #1,B$:PRINT LEN(B$);EOF(1):END';
  assert.equal(runApplicationBasic(source,files),' 0  0 \n 4 -1 \n');
});

test('numeric INPUT# returns zero for an empty line', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','\r\n23\r\n');
  const source='10 OPEN "LEVEL.DAT" FOR INPUT AS #1\n20 INPUT #1,A:PRINT A;EOF(1)\n30 INPUT #1,B:PRINT B;EOF(1):END';
  assert.equal(runApplicationBasic(source,files),' 0  0 \n 23 -1 \n');
});

test('INPUT# retains trailing spaces in unquoted and spaces inside quoted strings', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','  ALICE  \r\n"  BOB  "\r\n');
  const source='10 OPEN "LEVEL.DAT" FOR INPUT AS #1\n20 INPUT #1,A$:INPUT #1,B$\n30 PRINT LEN(A$);ASC(LEFT$(A$,1));LEN(B$);ASC(LEFT$(B$,1));ASC(RIGHT$(B$,1)):END';
  assert.equal(runApplicationBasic(source,files),' 7  65  7  32  32 \n');
});

test('EOF follows a final quoted INPUT# field with or without line ending', () => {
  for(const input of ['"HELLO"\r\n','"HELLO"','"HELLO"  \r\n']){
    const files=createBrowserFiles();files.writeFile('T.DAT',input);
    const source='10 OPEN "T.DAT" FOR INPUT AS #1\n20 INPUT #1,A$:PRINT LEN(A$);EOF(1):END';
    assert.equal(runApplicationBasic(source,files),' 5 -1 \n');
  }
});

test('quoted INPUT# leaves the following line available', () => {
  const files=createBrowserFiles();files.writeFile('T.DAT','"HELLO"\r\nNEXT\r\n');
  const source='10 OPEN "T.DAT" FOR INPUT AS #1\n20 INPUT #1,A$:LINE INPUT #1,B$:PRINT A$;" ";B$:END';
  assert.equal(runApplicationBasic(source,files),'HELLO NEXT\n');
});

test('INPUT# numeric empty fields are zero and trailing whitespace reaches EOF', () => {
  for(const [input,read,expected] of [
    ['10,,30\r\n','INPUT #1,A,B',' 10  0  0 \n'],
    ['10,\r\n','INPUT #1,A,B',' 10  0 -1 \n'],
    ['10  \r\n','INPUT #1,A:B=0',' 10  0 -1 \n'],
  ]) {
    const files=createBrowserFiles();files.writeFile('T.DAT',input);
    const source=`10 OPEN "T.DAT" FOR INPUT AS #1\n20 ${read}\n30 PRINT A;B;EOF(1)\n40 CLOSE #1:END`;
    assert.equal(runApplicationBasic(source,files),expected);
  }
});

test('MSX sequential files write, close, reopen and read in browser storage', () => {
  const files=createBrowserFiles();
  const source='10 OPEN "TEST.TXT" FOR OUTPUT AS #1\n20 PRINT #1,"HELLO,42"\n30 CLOSE #1\n40 OPEN "TEST.TXT" FOR INPUT AS #1\n50 INPUT #1,A$,N\n60 CLOSE #1\n70 PRINT A$;N\n80 END';
  assert.equal(runApplicationBasic(source,files),'HELLO 42 \n');
  assert.equal(files.readFile('test.txt'),'HELLO,42\r\n');
});

test('persistent storage survives a new instance and missing storage uses memory', () => {
  const map=new Map(),storage={get length(){return map.size},key(i){return [...map.keys()][i]},getItem(k){return map.has(k)?map.get(k):null},setItem(k,v){map.set(k,v)},removeItem(k){map.delete(k)}};
  const files=createBrowserFiles(storage);files.importFile('notes.txt',new TextEncoder().encode('HELLO'));
  assert.equal(createBrowserFiles(storage).readFile('NOTES.TXT'),'HELLO');
  assert.throws(()=>files.importFile('NOTES.TXT','NEW'),/существует/);
  const temporary=createBrowserFiles({getItem(){throw Error('blocked')}});
  assert.equal(temporary.persistent,false);assert.equal(temporary.writeFile('T','A'),true);assert.equal(temporary.readFile('T'),'A');
});

test('output data is retained even if program does not close the file', () => {
  const files=createBrowserFiles();
  const output=files.openChannel('x.txt','wb');assert.ok(output);assert.equal(output.write(65),true);
  assert.equal(files.readFile('X.TXT'),'A');assert.equal(files.openChannel('missing.txt','rb'),null);
});

test('import, channel write and export preserve bytes and line endings', () => {
  const files=createBrowserFiles();
  const input=Uint8Array.of(32,32,65,32,13,10,10,66,13,0xc1,255);
  files.importFile('spaces.txt',input);
  assert.deepEqual(files.exportFile('SPACES.TXT'),input);
  const output=files.openChannel('out.txt','wb');
  for(const byte of input) assert.equal(output.write(byte),true);
  assert.deepEqual(files.exportFile('out.txt'),input);
  assert.equal(files.exportFile('missing.txt'),null);
});

test('EOF and LINE INPUT# read all lines including a blank line', () => {
  const files=createBrowserFiles(); files.writeFile('TEST.TXT','HELLO,WORLD\r\n\r\nLAST');
  const source='10 OPEN "TEST.TXT" FOR INPUT AS #1\n20 IF EOF(1) THEN 60\n30 LINE INPUT #1,A$:PRINT "[";A$;"]"\n40 GOTO 20\n60 CLOSE #1:END';
  assert.equal(runApplicationBasic(source,files),'[HELLO,WORLD]\n[]\n[LAST]\n');
});

test('LINE INPUT# reports input past end after last line without newline', () => {
  const files=createBrowserFiles();files.writeFile('T.DAT','\r\nLAST');
  const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 LINE INPUT #1,A$:PRINT LEN(A$);EOF(1)\n40 LINE INPUT #1,B$:PRINT LEN(B$);EOF(1)\n50 LINE INPUT #1,C$:END\n100 PRINT ERR;ERL:END';
  assert.equal(runApplicationBasic(source,files),' 0  0 \n 4 -1 \n 55  50 \n');
});

test('LINE INPUT# stops at DOS EOF marker and preserves it', () => {
  for(const [bytes,expected] of [
    [[26,65],' 55  30 -1 \n'],
    [[65,66,26,67,68],' 2 -1 \n 55  40 -1 \n'],
  ]){
    const files=createBrowserFiles();files.importFile('T.DAT',Uint8Array.from(bytes));
    const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 LINE INPUT #1,A$:PRINT LEN(A$);EOF(1)\n40 LINE INPUT #1,B$:END\n100 PRINT ERR;ERL;EOF(1):END';
    assert.equal(runApplicationBasic(source,files),expected);
  }
});

test('INPUT# and LINE INPUT# report a closed channel', () => {
  for(const instruction of ['INPUT #1,A$','LINE INPUT #1,A$']){
    const source=`10 ON ERROR GOTO 100\n20 ${instruction}\n30 END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,createBrowserFiles()),' 59  20 \n');
  }
});

test('INPUT# reports input past end after last value', () => {
  const files=createBrowserFiles();files.writeFile('T.DAT','10,20\r\n');
  const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 INPUT #1,A,B:PRINT A;B;EOF(1)\n40 INPUT #1,C:END\n100 PRINT ERR;ERL:END';
  assert.equal(runApplicationBasic(source,files),' 10  20 -1 \n 55  40 \n');
});

test('numeric INPUT# accepts a numeric prefix and maps nonnumeric fields to zero', () => {
  const files=createBrowserFiles();files.writeFile('T.DAT','ABC,A1,12Z,-Z,30\r\n');
  const source='10 OPEN "T.DAT" FOR INPUT AS #1\n20 INPUT #1,A,B,C,D,E\n30 PRINT A;B;C;D;E\n40 CLOSE #1:END';
  assert.equal(runApplicationBasic(source,files),' 0  0  12  0  30 \n');
});

test('file I/O in the wrong direction reports bad file mode', () => {
  for(const name of ['PRINT_INPUT','INPUT_OUTPUT','LINE_OUTPUT']){
    const files=createBrowserFiles();files.writeFile('T.DAT','A\r\n');
    const open=name==='PRINT_INPUT'?'OPEN "T.DAT" FOR INPUT AS #1':'OPEN "OUT.DAT" FOR OUTPUT AS #1';
    const command=name==='PRINT_INPUT'?'PRINT #1,"A"':name==='INPUT_OUTPUT'?'INPUT #1,A$':'LINE INPUT #1,A$';
    const source=`10 ON ERROR GOTO 100\n20 ${open}\n30 ${command}\n40 END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),' 52  30 \n');
  }
});

test('opening the same input file twice reports file already open', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10,20\r\n');
  const source='10 MAXFILES=2:ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1:OPEN "LEVEL.DAT" FOR INPUT AS #2\n30 END\n100 PRINT ERR;ERL:END';
  assert.equal(runApplicationBasic(source,files),' 54  20 \n');
});

test('INPUT channels with distinct filename case read same file independently', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10,20\r\n');
  const source='10 MAXFILES=2:OPEN "LEVEL.DAT" FOR INPUT AS #1:OPEN "level.dat" FOR INPUT AS #2\n20 INPUT #1,A:INPUT #2,B:INPUT #1,C:INPUT #2,D\n30 PRINT A;B;C;D:END';
  assert.equal(runApplicationBasic(source,files),' 10  10  20  20 \n');
});

test('drive A alias of an already open INPUT filename is rejected', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10');
  const source='10 MAXFILES=2:ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1:OPEN "A:LEVEL.DAT" FOR INPUT AS #2\n30 END\n100 PRINT ERR;ERL:END';
  assert.equal(runApplicationBasic(source,files),' 54  20 \n');
});

test('OPEN with drive A reads and appends the unprefixed virtual file', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10\r\n');
  const source='10 OPEN "A:LEVEL.DAT" FOR INPUT AS #1:INPUT #1,A:CLOSE #1\n20 OPEN "a:level.dat" FOR APPEND AS #1:PRINT #1,"X";:CLOSE #1\n30 PRINT A:END';
  assert.equal(runApplicationBasic(source,files),' 10 \n');
  assert.equal(files.readFile('LEVEL.DAT'),'10\r\nX\x1a');
  assert.equal(files.readFile('A:LEVEL.DAT'),null);
});

test('drive A OPEN does not overwrite an existing distinct legacy literal key', () => {
  const files=createBrowserFiles();files.writeFile('LEVEL.DAT','PLAIN');files.writeFile('A:LEVEL.DAT','LEGACY');
  runApplicationBasic('10 OPEN "A:LEVEL.DAT" FOR OUTPUT AS #1:PRINT #1,"NEW";:CLOSE #1:END',files);
  assert.equal(files.readFile('LEVEL.DAT'),'PLAIN');
  assert.equal(files.readFile('A:LEVEL.DAT'),'NEW');
});

test('opening one file twice in INPUT/OUTPUT modes reports file already open', () => {
  for(const [first,second] of [['INPUT','OUTPUT'],['OUTPUT','INPUT'],['OUTPUT','OUTPUT']]){
    const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10,20\r\n');
    const source=`10 MAXFILES=2:ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR ${first} AS #1:OPEN "level.dat" FOR ${second} AS #2\n30 END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),' 54  20 \n');
  }
});

test('opening one file twice with APPEND reports file already open', () => {
  for(const [first,second] of [['APPEND','INPUT'],['INPUT','APPEND'],['APPEND','APPEND'],['OUTPUT','APPEND'],['APPEND','OUTPUT']]){
    const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10,20\r\n');
    const source=`10 MAXFILES=2:ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR ${first} AS #1:OPEN "level.dat" FOR ${second} AS #2\n30 END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),' 54  20 \n');
  }
});

test('closed input files can reopen and different files can be open together', () => {
  const files=createBrowserFiles();files.writeFile('A.DAT','10');files.writeFile('B.DAT','20');
  const source='10 MAXFILES=2:OPEN "A.DAT" FOR INPUT AS #1:OPEN "B.DAT" FOR INPUT AS #2\n20 CLOSE #1:OPEN "a.dat" FOR INPUT AS #1\n30 INPUT #1,A:INPUT #2,B:PRINT A;B:CLOSE:END';
  assert.equal(runApplicationBasic(source,files),' 10  20 \n');
});

test('INPUT$ reports past end, closed channel and output channel errors', () => {
  for(const [name,expected] of [['PAST_END',55],['CLOSED',59],['OUTPUT',55]]){
    const files=createBrowserFiles();files.writeFile('T.DAT','A');
    const open=name==='PAST_END'?'OPEN "T.DAT" FOR INPUT AS #1':name==='OUTPUT'?'OPEN "OUT.DAT" FOR OUTPUT AS #1':'REM CLOSED';
    const count=name==='PAST_END'?2:1;
    const source=`10 ON ERROR GOTO 100\n20 ${open}\n30 A$=INPUT$(${count},#1):END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),` ${expected}  30 \n`);
  }
});

test('INPUT$ truncates checked fractional channel numbers toward zero', () => {
  for(const [channel,expected] of [[-0.1,'ERROR 59  30 \n'],[0.9,'ERROR 59  30 \n'],[1.9,' 13 \n']]){
    const files=createBrowserFiles();files.writeFile('T.DAT','\r\nLAST');
    const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 PRINT ASC(INPUT$(1,#${channel})):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),expected);
  }
});

test('INPUT$ truncates checked upper fractional lengths before range validation', () => {
  for(const [count,expected] of [[255.9,' 255 \n'],[256.1,'ERROR 5  30 \n']]){
    const files=createBrowserFiles();files.writeFile('T.DAT','A'.repeat(255));
    const source=`10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 PRINT LEN(INPUT$(${count},#1)):END\n100 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,files),expected);
  }
});

test('INPUT$ respects DOS EOF marker without consuming it', () => {
  const files=createBrowserFiles();files.importFile('T.DAT',Uint8Array.of(65,26,66));
  const source='10 ON ERROR GOTO 100\n20 OPEN "T.DAT" FOR INPUT AS #1\n30 A$=INPUT$(1,#1):PRINT ASC(A$);EOF(1)\n40 B$=INPUT$(1,#1):END\n100 PRINT ERR;ERL;EOF(1):END';
  assert.equal(runApplicationBasic(source,files),' 65 -1 \n 55  40 -1 \n');
});

test('opening a missing file for INPUT or APPEND reports file not found', () => {
  for(const mode of ['INPUT','APPEND']){
    const source=`10 ON ERROR GOTO 100\n20 OPEN "NOFILE" FOR ${mode} AS #1\n30 END\n100 PRINT ERR;ERL:END`;
    assert.equal(runApplicationBasic(source,createBrowserFiles()),' 53  20 \n');
  }
});

test('APPEND retains the existing file contents', () => {
  const files=createBrowserFiles();files.writeFile('T.DAT','A');
  runApplicationBasic('10 OPEN "T.DAT" FOR APPEND AS #1\n20 PRINT #1,"B";:CLOSE #1:END',files);
  assert.equal(files.readFile('T.DAT'),'AB\x1a');
});

test('APPEND writes before a trailing DOS EOF marker on first write', () => {
  const files=createBrowserFiles();files.importFile('T.DAT',Uint8Array.of(65,26));
  const source='10 OPEN "T.DAT" FOR APPEND AS #1:PRINT #1,"B";:CLOSE #1\n20 OPEN "T.DAT" FOR INPUT AS #1:A$=INPUT$(1,#1):PRINT ASC(A$);EOF(1)\n30 B$=INPUT$(1,#1):PRINT ASC(B$);EOF(1):END';
  assert.equal(runApplicationBasic(source,files),' 65  0 \n 66 -1 \n');
  assert.deepEqual(files.exportFile('T.DAT'),Uint8Array.of(65,66,26));
});

test('APPEND without writing preserves EOF; writing advances the first marker', () => {
  const files=createBrowserFiles();files.importFile('END.DAT',Uint8Array.of(65,26));
  runApplicationBasic('10 OPEN "END.DAT" FOR APPEND AS #1:CLOSE #1:END',files);
  assert.deepEqual(files.exportFile('END.DAT'),Uint8Array.of(65,26));
  files.importFile('MID.DAT',Uint8Array.of(65,26,67));
  runApplicationBasic('10 OPEN "MID.DAT" FOR APPEND AS #1:PRINT #1,"B";:CLOSE #1:END',files);
  assert.deepEqual(files.exportFile('MID.DAT'),Uint8Array.of(65,66,26));
});

test('UTF-8 and KOI8-R text files preserve encoding, Russian, spaces and newlines', () => {
  const files=createBrowserFiles(), source='  Ёж и подъезд  \r\n\r\nПривет\n';
  const utf8=new TextEncoder().encode(source), koi=encodeMsxText(source);
  files.importTextFile('utf8.txt',utf8);files.importTextFile('msx.txt',koi);
  assert.deepEqual(files.exportFile('utf8.txt'),utf8);
  assert.deepEqual(files.exportFile('msx.txt'),koi);
  const result=runApplicationBasic('10 OPEN "utf8.txt" FOR INPUT AS #1\n20 LINE INPUT #1,A$:PRINT "[";A$;"]"\n30 CLOSE #1:END',files);
  assert.equal(result,'[  Ёж и подъезд  ]\n');
  const withBom=new Uint8Array(utf8.length+3);withBom.set([0xef,0xbb,0xbf]);withBom.set(utf8,3);
  files.importTextFile('bom.txt',withBom);assert.deepEqual(files.exportFile('bom.txt'),withBom);
  const map=new Map(),storage={get length(){return map.size},key(i){return [...map.keys()][i]},getItem(k){return map.has(k)?map.get(k):null},setItem(k,v){map.set(k,v)},removeItem(k){map.delete(k)}};
  createBrowserFiles(storage).importTextFile('ru.txt',utf8);
  const reopened=createBrowserFiles(storage);assert.deepEqual(reopened.exportFile('ru.txt'),utf8);assert.deepEqual(reopened.listFiles(),['RU.TXT']);
});
