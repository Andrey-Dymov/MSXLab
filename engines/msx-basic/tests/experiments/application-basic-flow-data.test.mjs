import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('RETURN 0 jumps to an existing line zero', () => {
  const source='0 IF A=1 THEN PRINT "ZERO":END\n10 A=1:GOSUB 100:PRINT "WRONG":END\n100 RETURN 0';
  assert.equal(runApplicationBasic(source),'ZERO\n');
});

test('RESTORE requires an existing target line and then seeks its DATA', () => {
  assert.match(runApplicationBasic('10 RESTORE 21:READ A:END\n20 DATA 11\n30 DATA 22'), /Undefined line number/);
  assert.equal(runApplicationBasic('10 RESTORE 20:READ A:PRINT A:END\n20 REM no data here\n30 DATA 22'), ' 22 \n');
  assert.equal(runApplicationBasic('0 DATA 42\n10 RESTORE 0:READ A:PRINT A:END'), ' 42 \n');
});

test('RESTORE reports missing target lines between and after DATA', () => {
  for(const target of [150,250]){
    const source=`10 ON ERROR GOTO 300\n20 RESTORE ${target}:READ A:END\n100 DATA 11\n200 DATA 22\n300 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),'ERROR 8  20 \n');
  }
});

test('RESTORE on an existing non-DATA line seeks the next DATA', () => {
  for(const [target,expected] of [[150,' 22 \n'],[250,'ERROR 4  20 \n']]){
    const source=`10 ON ERROR GOTO 300\n20 RESTORE ${target}:READ A:PRINT A\n30 END\n100 DATA 11\n150 REM NO DATA HERE\n200 DATA 22\n250 REM NO DATA AFTER\n300 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('READ accepts leading, consecutive and trailing empty DATA values', () => {
  for(const [source,output] of [
    ['10 DATA 1,,3:READ A,B,C:PRINT A;B;C:END', ' 1  0  3 \n'],
    ['10 DATA ,3:READ A,B:PRINT A;B:END', ' 0  3 \n'],
    ['10 DATA 1,:READ A,B:PRINT A;B:END', ' 1  0 \n'],
    ['10 DATA :DATA 2:READ A,B:PRINT A;B:END', ' 0  2 \n'],
    ['10 DATA ,,:READ A,B,C:PRINT A;B;C:END', ' 0  0  0 \n'],
    ['10 DATA 1,,3:READ A$,B$,C$:PRINT "[";A$;"][";B$;"][";C$;"]":END', '[1][][3]\n'],
    ['10 DATA 1,\n20 DATA 2\n30 RESTORE 10:READ A,B,C:PRINT A;B;C:END', ' 1  0  2 \n'],
  ]) assert.equal(runApplicationBasic(source),output,source);
});

test('READ accepts octal DATA alongside binary and hexadecimal DATA', () => {
  const source='10 READ A,B,C,D:PRINT A;B;C;D:END\n100 DATA &O17,&O377,&B1010,&HFF';
  assert.equal(runApplicationBasic(source),' 15  255  10  255 \n');
});

test('READ into an integer reports overflow beyond signed 16-bit bounds', () => {
  for(const [value,expected] of [[-32768,' 1 \n'],[32767,' 1 \n'],[-32769,'ERROR 6  20 \n'],[32768,'ERROR 6  20 \n']]){
    const source=`10 ON ERROR GOTO 300\n20 READ A%\n30 PRINT -(A%=${value}):END\n100 DATA ${value}\n300 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('READ into an integer truncates checked fractional values before overflow', () => {
  for(const [value,expected] of [[-32768.5,'-32768 \n'],[32767.5,' 32767 \n'],[-1.5,'-1 \n'],[1.5,' 1 \n'],[-32769.1,'ERROR 6  20 \n'],[32768.1,'ERROR 6  20 \n']]){
    const source=`10 ON ERROR GOTO 300\n20 READ A%\n30 PRINT A%:END\n100 DATA ${value}\n300 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('READ into strings retains radix DATA as text', () => {
  const source='10 READ A$,B$,C$:PRINT A$;"/";B$;"/";C$:END\n100 DATA &HFF,&B10,&O17';
  assert.equal(runApplicationBasic(source),'&HFF/&B10/&O17\n');
});

test('READ accepts empty octal prefix and reports overflow', () => {
  assert.equal(runApplicationBasic('10 READ A:PRINT A:END\n100 DATA &O'),' 0 \n');
  const source='10 ON ERROR GOTO 300\n20 READ A:END\n100 DATA &O200000\n300 PRINT "ERROR";ERR;ERL:END';
  assert.equal(runApplicationBasic(source),'ERROR 6  20 \n');
});

test('READ accepts empty hex and binary prefixes and reports overflow', () => {
  assert.equal(runApplicationBasic('10 READ A,B:PRINT A;B:END\n100 DATA &H,&B'),' 0  0 \n');
  for(const literal of ['&H10000','&B10000000000000000']){
    const source=`10 ON ERROR GOTO 300\n20 READ A:END\n100 DATA ${literal}\n300 PRINT "ERROR";ERR;ERL:END`;
    assert.equal(runApplicationBasic(source),'ERROR 6  20 \n');
  }
});

test('NEXT retains its final value for positive, negative and nested loops', () => {
  for(const [source,output] of [
    ['10 FOR I=1 TO 2:NEXT I:PRINT I:END',' 3 \n'],
    ['10 FOR I=2 TO 1 STEP -1:NEXT I:PRINT I:END',' 0 \n'],
    ['10 FOR I=1 TO 2:FOR J=2 TO 1 STEP -1:NEXT J,I:PRINT I;J:END',' 3  0 \n'],
    ['10 FOR I=0 TO 0 STEP .5:NEXT I:PRINT I:END',' .5 \n'],
    ['10 FOR I=2 TO 1:NEXT I:PRINT I:END',' 3 \n'],
  ]) assert.equal(runApplicationBasic(source),output,source);
});

test('FOR integer control variable matches checked fractional and overflow cases', () => {
  const cases=[['1.5','4.5','1.5',' 4  5 \n'],['-1.5','-4.5','-1.5',' 4 -5 \n'],['0','2.9','1',' 3  3 \n'],['32766','32767','1','ERROR 6  30  2 \n'],['-32767','-32768','-1','ERROR 6  30  2 \n'],['3.9','2.1','1',' 1  4 \n']];
  for(const [start,end,step,expected] of cases){
    const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=${start} TO ${end} STEP ${step}:N=N+1:IF N>10 THEN 90\n30 NEXT I%\n40 PRINT N;I%:END\n90 PRINT "LIMIT";N:END\n100 PRINT "ERROR";ERR;ERL;N:END`;
    assert.equal(runApplicationBasic(source),expected);
  }
});

test('NEXT raises overflow when an integer loop counter leaves its range', () => {
  for(const source of [
    '10 FOR I%=32767 TO 32767:NEXT I%:PRINT I%:END',
    '10 FOR I%=-32768 TO -32768 STEP -1:NEXT I%:PRINT I%:END',
  ]) assert.equal(runApplicationBasic(source),'\nOverflow in 10',source);
});

test('READ invalid numeric DATA reports DATA line in ERL, overflow reports READ line as on PAL',()=>{
 for(const [literal,error,line] of [['&HG',2,100],['&H1G',2,100],['&B2',2,100],['&O8',2,100],['&H10000',6,20],['&O200000',6,20]]) {
  const source=`10 ON ERROR GOTO 300\n20 READ A:END\n100 DATA ${literal}\n300 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  ${line} \n`,literal);
 }
 assert.equal(runApplicationBasic('10 ON ERROR GOTO 300\n20 ERROR 5\n300 PRINT "ERROR";ERR;ERL:END'),'ERROR 5  20 \n');
});

test('READ invalid DATA resumes at the next statement with DATA line in ERL, as on PAL',()=>{
 const source='10 ON ERROR GOTO 300\n20 N=0:READ A:POKE &HC100,11\n30 RESTORE 110:N=1:READ B:POKE &HC101,22\n40 PRINT PEEK(&HC100);PEEK(&HC101);PEEK(&HC110);PEEK(&HC111);PEEK(&HC120);PEEK(&HC121):END\n100 DATA &HG\n110 DATA &O8\n300 POKE &HC110+N,ERR:POKE &HC120+N,ERL:RESUME NEXT';
 assert.equal(runApplicationBasic(source),' 11  22  2  2  100  110 \n');
});

test('stormres READ string and nested IF branches match selected PAL cases',()=>{
 const source='10 FOR I=0 TO 2:READ A$:Z=0\n20 IF A$="-1" THEN Z=1 ELSE IF LEN(A$)<5 THEN Z=2 ELSE Z=3\n30 POKE &HC100+I,Z:NEXT I\n40 PRINT PEEK(&HC100);PEEK(&HC101);PEEK(&HC102):END\n100 DATA "-1","AB","ABCDEF"';
 assert.equal(runApplicationBasic(source),' 1  2  3 \n');
});


test('NEXT compares the stored integer counter when a fractional step truncates',()=>{
 for(const [start,step] of [[2,0.9],[-2,-0.9]]){
  const source=`10 N=0:FOR I%=${start} TO ${start} STEP ${step}:N=N+1:IF N>5 THEN 90\n20 NEXT I%\n30 PRINT "FINISHED";N;I%:END\n90 PRINT "LIMIT";N;I%:END`;
  assert.equal(runApplicationBasic(source),`LIMIT 6 ${start >= 0 ? " " : ""}${start} \n`);
 }
});


test('integer FOR truncates fractional step before crossing zero',()=>{
 for(const [start,end,step] of [[-2,2,0.9],[2,-2,-0.9]]){
  const source=`10 N=0:FOR I%=${start} TO ${end} STEP ${step}:N=N+1:IF I%<>${start} THEN 80
15 IF N>=12 THEN 90
20 NEXT I%
30 PRINT "FINISHED":END
80 PRINT "BAD":END
90 PRINT "LIMIT";N;I%:END`;
  assert.equal(runApplicationBasic(source),`LIMIT 12 ${start >= 0 ? " " : ""}${start} \n`);
 }
});

test('integer FOR preserves the original fractional variable STEP',()=>{
 for(const [start,end,step,final] of [[-2,2,1.9,3],[2,-2,-1.9,-3]]){
  const source=`10 S=${step}:N=0:FOR I%=${start} TO ${end} STEP S:N=N+1:IF I%<>${start}+${Math.sign(step)}*(N-1) THEN 80\n15 S=0:IF N>=12 THEN 90\n20 NEXT I%\n30 PRINT "DONE";N;I%:END\n80 PRINT "BAD":END\n90 PRINT "LIMIT":END`;
  assert.equal(runApplicationBasic(source),`DONE 5 ${final >= 0 ? ' ' : ''}${final} \n`);
 }
});


test('integer FOR validates fractional STEP range before entering the loop',()=>{
 for(const [step,expected] of [[32767.5,'DONE 1  32767 \n'],[32768,'ERROR 6  20  0 \n'],[-32768.5,'DONE 1 -32768 \n'],[-32769,'ERROR 6  20  0 \n'],[0,'LIMIT 12  0 \n']]){
  const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=0 TO 0 STEP ${step}:N=N+1:IF N>=12 THEN 90\n30 NEXT I%\n40 PRINT "DONE";N;I%:END\n90 PRINT "LIMIT";N;I%:END\n100 PRINT "ERROR";ERR;ERL;N:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});


test('integer FOR validates TO range before entering the loop',()=>{
 for(const [start,end,step,expected] of [[32767,32768.5,1,'ERROR 6  20  0 \n'],[32767,32769,1,'ERROR 6  20  0 \n'],[-32768,-32768.5,-1,'ERROR 6  30  1 \n'],[-32768,-32769,-1,'ERROR 6  20  0 \n']]){
  const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=${start} TO ${end} STEP ${step}:N=N+1:IF N>=12 THEN 90\n30 NEXT I%\n40 PRINT "FINISHED";N;I%:END\n90 PRINT "LIMIT";N;I%:END\n100 PRINT "ERROR";ERR;ERL;N:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});


test('RESTORE checks the literal target line before rejecting trailing text',()=>{
 for(const [operand,hasLine0,hasLine100,expected] of [['T',false,false,8],['100+100',false,false,8],['T',true,true,2],['100+100',true,true,2]]){
  const source=`${hasLine0?'0 GOTO 10\n':''}10 ON ERROR GOTO 900\n20 RESTORE ${operand}\n30 PRINT "OK":END\n${hasLine100?'100 DATA 1\n':''}900 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${expected}  20 \n`);
 }
});

test('integer FOR validates initial values at the signed bounds',()=>{
 for(const [start,end,step,expected] of [[32767.5,32767,1,'ERROR 6  30  1 \n'],[32768,32767,1,'ERROR 6  20  0 \n'],[-32768.5,-32768,-1,'ERROR 6  30  1 \n'],[-32769,-32768,-1,'ERROR 6  20  0 \n']]){
  const source=`10 ON ERROR GOTO 100\n20 N=0:FOR I%=${start} TO ${end} STEP ${step}:N=N+1:IF N>=12 THEN 90\n30 NEXT I%\n40 PRINT "FINISHED":END\n90 PRINT "LIMIT":END\n100 PRINT "ERROR";ERR;ERL;N:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});

test('NEXT reports unmatched loops after applying matched counters',()=>{
 for(const [body,i,j] of [['NEXT',0,0],['FOR I=1 TO 1:NEXT J',1,0],['FOR I=1 TO 1:NEXT I,J',2,0],['FOR J=1 TO 1:FOR I=1 TO 1:NEXT I,K',2,1],['FOR I=1 TO 1:FOR J=1 TO 1:NEXT I,J',2,1]]){
  const source=`10 ON ERROR GOTO 100\n20 ${body}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL;I;J:END`;
  assert.equal(runApplicationBasic(source),`ERROR 1  20  ${i}  ${j} \n`);
 }
});


test('ON GOTO and GOSUB truncate selectors and enforce the byte range',()=>{
 for(const kind of ['GOTO','GOSUB']) for(const [value,expected] of [[0.9,'OK 3 \n'],[1.9,'OK 1 \n'],[-0.5,'OK 3 \n'],[-1,'ERROR 5  20 \n'],[255,'OK 3 \n'],[256,'ERROR 5  20 \n']]){
  const tail=kind==='GOSUB'?'RETURN':'GOTO 70';
  const source=`10 ON ERROR GOTO 200\n20 ON ${value} ${kind} 100,110\n30 IF X=0 THEN X=3:GOTO 70\n70 PRINT "OK";X:END\n100 X=1:${tail}\n110 X=2:${tail}\n200 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});

test('ON GOTO and GOSUB accept fractional selectors and reject strings',()=>{
 for(const kind of ['GOTO','GOSUB']) for(const [value,expected] of [['-1.9','ERROR 5  20 \n'],['-0.9','OK 3 \n'],['255.9','OK 3 \n'],['256.1','ERROR 5  20 \n'],['"A"','ERROR 13  20 \n']]){
  const tail=kind==='GOSUB'?'RETURN':'GOTO 70';
  const source=`10 ON ERROR GOTO 200\n20 ON ${value} ${kind} 100,110\n30 IF X=0 THEN X=3:GOTO 70\n70 PRINT "OK";X:END\n100 X=1:${tail}\n110 X=2:${tail}\n200 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected);
 }
});


test('AND OR XOR truncate fractional operands before checking integer bounds',()=>{
 const cases={AND:[1,3,1,0],OR:[3,-1,32767,-32767],XOR:[2,-4,32766,-32767]};
 for(const [op,values] of Object.entries(cases)) for(const [left,right,expected] of [['1.9','3',values[0]],['-1.9','3',values[1]],['32767.5','1',values[2]],['-32768.5','1',values[3]],['32768','1',null],['"A"','1','type'],['1','"A"','type']]){
  const source=`10 ON ERROR GOTO 100\n20 R=${left} ${op} ${right}\n30 PRINT "OK";R:END\n100 PRINT "ERROR";ERR;ERL:END`;
  const output=expected===null?'ERROR 6  20 \n':expected==='type'?'ERROR 13  20 \n':`OK${expected>=0?' ':''}${expected} \n`;
  assert.equal(runApplicationBasic(source),output);
 }
});


test('NOT EQV IMP truncate fractional operands before checking integer bounds',()=>{
 const cases={NOT:[-2,0,-32768,32767],EQV:[-1,1,-32767,32766],IMP:[-1,1,-32767,32767]};
 for(const [op,values] of Object.entries(cases)) for(const [value,expected] of [['1.9',values[0]],['-1.9',values[1]],['32767.5',values[2]],['-32768.5',values[3]],['32768',null],['"A"','type']]){
  const expr=op==='NOT'?`NOT ${value}`:`${value} ${op} 1`;
  const source=`10 ON ERROR GOTO 100\n20 R=${expr}\n30 PRINT "OK";R:END\n100 PRINT "ERROR";ERR;ERL:END`;
  const output=expected===null?'ERROR 6  20 \n':expected==='type'?'ERROR 13  20 \n':`OK${expected>=0?' ':''}${expected} \n`;
  assert.equal(runApplicationBasic(source),output);
 }
});

test('EQV and IMP check fractional right operands and type boundaries',()=>{
 const cases={EQV:[-1,1,-32767,32766,-32767,32766],IMP:[-1,-1,-1,-2,-1,-2]};
 for(const [op,values] of Object.entries(cases)) for(const [left,right,expected] of [['1','1.9',values[0]],['1','-1.9',values[1]],['1','32767.5',values[2]],['1','-32768.5',values[3]],['1','32767',values[4]],['1','-32768',values[5]],['1','32768',null],['1','-32769',null],['"A"','1','type'],['1','"A"','type']]){
  const source=`10 ON ERROR GOTO 100\n20 R=${left} ${op} ${right}\n30 PRINT "OK";R:END\n100 PRINT "ERROR";ERR;ERL:END`;
  const output=expected===null?'ERROR 6  20 \n':expected==='type'?'ERROR 13  20 \n':`OK${expected>=0?' ':''}${expected} \n`;
  assert.equal(runApplicationBasic(source),output);
 }
});


test('NOT numeric expression evaluates the array before rejecting a string addend',()=>{
 const source='10 ON ERROR GOTO 100\n20 R=NOT A(0)+"A"\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:RESUME 150\n150 ON ERROR GOTO 200:DIM A(10):PRINT "DIM OK":END\n200 PRINT "DIM ERROR";ERR:END';
 assert.equal(runApplicationBasic(source),'ERROR 13  20 \nDIM ERROR 10 \n');
});


test('numeric and string addition yields type mismatch for variables arrays and CHR$',()=>{
 for(const [setup,expr] of [['A=1:B$="X"','A+B$'],['DIM A(1):A(0)=1:B$="X"','A(0)+B$'],['DIM B$(1):A=1:B$(0)="X"','A+B$(0)'],['A=1','A+CHR$(65)'],['A=1:B$="X"','B$+A'],['DIM B$(1):A=1:B$(0)="X"','B$(0)+A'],['A=1','CHR$(65)+A']]){
  const source=`10 ON ERROR GOTO 100\n15 ${setup}\n20 R=${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),'ERROR 13  20 \n');
 }
});


test('numeric addition to checked string functions raises type mismatch',()=>{
 for(const expr of ['STR$(12)','LEFT$("ABC",1)','RIGHT$("ABC",1)','MID$("ABC",2,1)','SPACE$(1)','STRING$(1,65)','INKEY$']){
  const source=`10 ON ERROR GOTO 100\n20 R=1+${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),'ERROR 13  20 \n');
 }
});


test('numeric addition evaluates string function arguments before type mismatch',()=>{
 for(const [expr,error] of [['STR$(1/0)',11],['CHR$(256)',5],['SPACE$(-1)',5],['LEFT$("A",-1)',5],['STRING$(256,65)',5]]){
  const source=`10 ON ERROR GOTO 100\n20 A=1:R=A+${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});


test('numeric arithmetic evaluates string function arguments before type mismatch',()=>{
 for(const op of ['-','/','*','^']) for(const [expr,error] of [['CHR$(65)',13],['CHR$(256)',5],['STR$(12)',13],['STR$(1/0)',11]]){
  const source=`10 ON ERROR GOTO 100\n20 A=1:R=A${op}${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});


test('integer division and MOD evaluate string functions before type mismatch',()=>{
 for(const op of ['\\',' MOD ']) for(const [expr,error] of [['CHR$(65)',13],['CHR$(256)',5],['STR$(12)',13],['STR$(1/0)',11]]){
  const source=`10 ON ERROR GOTO 100\n20 A=1:R=A${op}${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});

test('bitwise operators preserve errors while evaluating string functions',()=>{
 for(const op of [' AND ',' OR ',' XOR ',' EQV ',' IMP ']) for(const [expr,error] of [['CHR$(65)',13],['CHR$(256)',5],['STR$(12)',13],['STR$(1/0)',11]]){
  const source=`10 ON ERROR GOTO 100\n20 A=1:R=A${op}${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});


test('numeric comparisons evaluate string functions before type mismatch',()=>{
 for(const op of ['=','<>','<','>','<=','>=']) for(const [expr,error] of [['CHR$(65)',13],['CHR$(256)',5],['STR$(12)',13],['STR$(1/0)',11]]){
  const source=`10 ON ERROR GOTO 100\n20 A=1:R=A${op}${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});


test('string operands preserve numeric RHS errors in addition and comparisons',()=>{
 for(const op of ['+','=','<>','<','>','<=','>=']) for(const left of ['CHR$(65)','STR$(12)']) for(const [right,error] of [['1',13],['1/0',op==='+'?13:11],['SQR(-1)',5],['ASC("")',5]]){
  const source=`10 ON ERROR GOTO 100\n20 R=${left}${op}${right}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});

test('arithmetic with a string left operand fails before evaluating numeric RHS',()=>{
 for(const op of ['-','*','/','^','\\',' MOD ']) for(const left of ['CHR$(65)','STR$(12)']) for(const right of ['1','1/0','SQR(-1)','ASC("")']){
  const source=`10 ON ERROR GOTO 100\n20 R=${left}${op}${right}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),'ERROR 13  20 \n');
 }
});

test('bitwise operators reject a string left operand before evaluating numeric RHS',()=>{
 for(const op of [' AND ',' OR ',' XOR ',' EQV ',' IMP ']) for(const left of ['CHR$(65)','STR$(12)']) for(const right of ['1','1/0','SQR(-1)','ASC("")']){
  const source=`10 ON ERROR GOTO 100\n20 R=${left}${op}${right}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),'ERROR 13  20 \n');
 }
});

test('numeric addition preserves errors from radix string functions',()=>{
 for(const fn of ['HEX$','OCT$','BIN$']) for(const [value,error] of [['12',13],['1/0',11],['65536',6]]){
  const source=`10 ON ERROR GOTO 100\n20 A=1:R=A+${fn}(${value})\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});

test('radix string functions truncate checked fractional bounds',()=>{
 const cases={ 'HEX$':['FFFF','0','7FFF','8000'], 'OCT$':['177777','0','77777','100000'], 'BIN$':['1111111111111111','0','111111111111111','1000000000000000'] };
 for(const [fn,values] of Object.entries(cases)) for(const [arg,expected] of [['-1.9',values[0]],['-0.5',values[1]],['32767.5',values[2]],['-32768.9',values[3]],['65536',null],['-32769',null]]){
  const source=`10 ON ERROR GOTO 100\n20 A$=${fn}(${arg})\n30 PRINT "OK:";A$:END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),expected===null?'ERROR 6  20 \n':`OK:${expected}\n`);
 }
});

test('substring functions preserve argument error order and types',()=>{
 for(const [expr,error] of [['LEFT$(1,1/0)',13],['RIGHT$(1,1/0)',13],['MID$(1,1/0,1/0)',13],['LEFT$("A",1/0)',11],['RIGHT$("A",1/0)',11],['MID$("A",1/0,1/0)',11],['MID$("A",1,1/0)',11],['LEFT$("A","B")',13],['MID$("A",1,"B")',13]]){
  const source=`10 ON ERROR GOTO 100\n20 A$=${expr}\n30 PRINT "OK":END\n100 PRINT "ERROR";ERR;ERL:END`;
  assert.equal(runApplicationBasic(source),`ERROR ${error}  20 \n`);
 }
});
