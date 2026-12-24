import test from 'node:test';
import assert from 'node:assert/strict';
import { runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';

test('lowercase keywords and variables preserve quoted text and DATA', () => {
  assert.match(runApplicationBasic('10 data MiXeD\n20 read a$:print a$;" Hi"'), /MiXeD Hi/);
  assert.match(runApplicationBasic('10 a=2:print a'), /2/);
});
test('CLS and text SCREEN modes clear the screen and preserve subsequent output', () => {
  let cleared = 0;
  const text = runApplicationBasic('10 print "before":cls:screen 1:print "after"', { clearScreen() { cleared++; } });
  assert.equal(text, 'after\n');
  assert.equal(cleared, 2);
  assert.throws(() => runApplicationBasic('10 screen 3'), /SCREEN 0/);
});
test('extended statements round-trip through BASIC LIST and text save', () => {
  const m = createMachine({dialect:'msx'}); m.initialize(); m.clearOutput();
  m.loadText('10 SCREEN 1:CLS\n20 PRINT "ok"');
  assert.match(m.saveText(), /SCREEN ?1:CLS/);
  m.processLine('LIST'); assert.match(m.getOutput(), /SCREEN ?1:CLS/);
});
test('6502 original dialect does not recognize MSX extensions', () => {
  const m = createMachine(); m.initialize(); m.loadText('10 CLS');
  assert.equal(m.state.services.MSX_STATEMENTS, undefined);
  assert.equal(m.saveText(), '10 CLS\n');
});

test('loads, lists, replaces and runs long numbered lines without corrupting following lines', () => {
  const machine = createMachine({dialect:'msx'});
  machine.initialize(); machine.clearOutput();
  const comment = 'A'.repeat(220);
  machine.loadText(`10 REM ${comment}\n20 PRINT "AFTER"`);
  assert.match(machine.saveText(), new RegExp(comment));
  machine.processLine('LIST'); assert.match(machine.getOutput().replace(/\r\n/g, ''), new RegExp(comment));
  machine.clearOutput(); machine.run(); assert.match(machine.getOutput(), /AFTER/);
  machine.processLine(`10 REM ${'B'.repeat(240)}`);
  assert.match(machine.saveText(), /BBBBBBBBBB/);
  assert.match(machine.saveText(), /20 PRINT/);
  assert.throws(() => machine.loadText(`30 REM ${'X'.repeat(249)}`), /255 bytes/);
});
test('long MSX text load preserves the original 6502 length limit', () => {
  const m = createMachine(); m.initialize();
  assert.throws(() => m.loadText(`10 REM ${'A'.repeat(220)}`), /127 bytes/);
});

test('KEY, COLOR and LOCATE update the host without hiding malformed commands', () => {
  const events = [];
  const result = runApplicationBasic('10 KEY OFF:COLOR 2,1,1:LOCATE 5,8:PRINT "OK"', {
    setFunctionKeysVisible(value) { events.push(['key', value]); },
    setColors(...values) { events.push(['color', ...values]); },
    locate(...values) { events.push(['locate', ...values]); },
  });
  assert.deepEqual(events, [['key',false],['color',2,1,1],['locate',5,8]]);
  assert.match(result, /OK/);
  assert.match(runApplicationBasic('10 COLOR 16,1,1'), /FC ERROR/);
});

test('MSX1 COLOR accepts an omitted second value but not an omitted third', () => {
  assert.match(runApplicationBasic('10 COLOR'), /Missing operand in 10/);
  assert.doesNotMatch(runApplicationBasic('10 COLOR 1,'), /ERROR/);
  assert.doesNotMatch(runApplicationBasic('10 COLOR ,'), /ERROR/);
  assert.match(runApplicationBasic('10 COLOR ,3,'), /Missing operand in 10/);
  assert.match(runApplicationBasic('10 COLOR ,,2,'), /SN ERROR/);
  assert.doesNotMatch(runApplicationBasic('10 COLOR ,,2:PRINT 1'), /ERROR/);
});

test('radix literals and VAL support hexadecimal and binary data', () => {
  const result=runApplicationBasic('10 PRINT &HFF;&B1010;VAL("&H7F");VAL("&B11")');
  assert.match(result, /255\s+10\s+127\s+3/);
});

test('MSX VAL ignores spaces in decimal numbers and stops at nonnumeric text', () => {
  assert.equal(runApplicationBasic('10 PRINT VAL("  -1.5E2X");VAL("1 2");VAL(" &H FF ")'), '-150  12  0 \n');
});

test('MSX output uses fourteen significant digits for tested numeric expressions', () => {
  assert.equal(runApplicationBasic('10 WIDTH 80:PRINT 1/3;2/7;12345678901234'), ' .33333333333333  .28571428571429  12345678901234 \n');
});

test('MSX parses tokenized signs in scientific notation', () => {
  assert.equal(runApplicationBasic('10 PRINT 1E+20;1E-4;1E4'), ' 1E+20  1E-04  10000 \n');
});
test('SWAP supports numbers and strings and rejects different types', () => {
  assert.match(runApplicationBasic('10 A=1:B=2:SWAP A,B:PRINT A;B'), /2\s+1/);
  assert.match(runApplicationBasic('10 A$="ONE":B$="TWO":SWAP A$,B$:PRINT A$;B$'), /TWOONE/);
  assert.match(runApplicationBasic('10 A=1:B$="TWO":SWAP A,B$'), /TM ERROR/);
});
test('ELSE, RESTORE line, RETURN line and apostrophe comments', () => {
  const p='10 DATA 1\n20 DATA 2\n30 RESTORE 20:READ A:IF A=2 THEN GOSUB 100 ELSE PRINT "BAD"\n40 PRINT "BAD":END\n100 RETURN 50\n50 PRINT "OK" \' ignored\n60 END';
  assert.match(runApplicationBasic(p), /OK/);
  assert.doesNotMatch(runApplicationBasic(p), /BAD|ERROR/);
});
test('SCREEN 2 and VRAM use the same video state', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();
  m.loadText('10 SCREEN 2,2,0:VPOKE 0,128:VPOKE 8192,241\n20 PRINT VPEEK(0);VDP(2)');m.run();
  assert.match(m.getOutput(), /128\s+6/);
  assert.equal(m.state.msxVideo.pixels()[0],15);
  assert.equal(m.state.msxVideo.pixels()[1],1);
});

test('SCREEN 2 uses VDP register masks for pattern and colour tables', async () => {
  const {createMsxVideo}=await import('../../src/experiments/application-basic/port6502/msx-video.mjs');
  const video=createMsxVideo(); video.screen2();
  video.write(0x1800+8*32,0); // First character of the middle third.
  video.write(0,0x80); video.write(0x800,0); // Different pattern in each third.
  video.write(0x2000,0x21); video.write(0x2800,0x41);
  video.register(4,0); video.register(3,0x80);
  assert.equal(video.pixels()[64*256],2); // Both tables mirror their first third.
  video.register(4,1); video.register(3,0xa0);
  assert.equal(video.pixels()[64*256],1); // The pattern now comes from the middle third.
  video.write(0x800,0x80);
  assert.equal(video.pixels()[64*256],4); // The colour does too.
});

test('STRIG function reflects the host trigger state', () => {
  assert.match(runApplicationBasic('10 PRINT STRIG(0)', {readTrigger:i=>i===0}), /-1/);
  assert.match(runApplicationBasic('10 PRINT STRIG(1)', {readTrigger:i=>i===0}), /0/);
});
test('cooperative execution yields and can be stopped', async () => {
  const {runApplicationBasicAsync}=await import('../../src/experiments/application-basic/runtime.mjs');
  const stop = new AbortController(); let turns=0;
  await assert.rejects(runApplicationBasicAsync('10 A=A+1:GOTO 10', {}, {signal:stop.signal,sliceSize:10,yieldControl:async()=>{if(++turns===3)stop.abort();}}),{name:'AbortError'});
  assert.equal(turns,3);
  assert.match(await runApplicationBasicAsync('10 PRINT 1+1', {}, {sliceSize:1,yieldControl:async()=>{}}), /2/);
});

test('READ advances across DATA lines and RETURN before ELSE returns normally', () => {
  const p='10 GOSUB 100:PRINT A;B;C:END\n100 READ A,B,C:IF C=3 THEN RETURN ELSE PRINT "BAD"\n200 DATA 1,2\n210 DATA 3';
  const out=runApplicationBasic(p); assert.match(out,/1\s+2\s+3/); assert.doesNotMatch(out,/ERROR|BAD/);
});

test('sprite collision uses pattern bits even when the colour is transparent', async () => {
  const {createMsxVideo}=await import('../../src/experiments/application-basic/port6502/msx-video.mjs');
  const video=createMsxVideo(); video.screen2(0); video.write(0x3800,128);
  video.putSprite(0,10,10,3,0); video.putSprite(1,10,10,5,0);
  assert.equal(video.hasSpriteCollision(),true);
  video.putSprite(1,20,10,5,0); assert.equal(video.hasSpriteCollision(),false);
  video.putSprite(1,10,10,0,0); assert.equal(video.hasSpriteCollision(),true);
});

test('SCREEN preserves omitted settings and rejects a trailing comma', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.clearOutput();
  m.loadText('10 SCREEN 2,2,0:VPOKE 0,128\n20 SCREEN ,1\n30 PRINT VPEEK(0)');m.run();
  assert.match(m.getOutput(),/128/); assert.equal(m.state.msxVideo.register(1)&3,1);
  assert.match(runApplicationBasic('10 SCREEN 2,'), /SN ERROR/);
});

test('CLS clears the graphics pattern and COLOR updates the border', () => {
  const m=createMachine({dialect:'msx'});m.initialize();m.loadText('10 SCREEN 2:VPOKE 0,255:COLOR 3,4,5:CLS:END');m.run();
  assert.equal(m.state.msxVideo.read(0),0);assert.equal(m.state.msxVideo.register(7)&15,5);
  assert.equal(m.state.msxVideo.read(8192),0x04);
  assert.equal(m.state.msxVideo.register(7),5);
});

test('PUT SPRITE supports omitted parameters and relative coordinates', () => {
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 SCREEN 2:PUT SPRITE 0,(5,6),4,2\n20 PUT SPRITE 1,STEP(3,4),,7\n30 PUT SPRITE 1,,3:END');m.run();
  assert.deepEqual(m.state.msxVideo.spritePosition(1),{x:8,y:10});
  assert.equal(m.state.msxVideo.read(0x1b07)&15,3);
});

test('READ parses radix DATA and a colon ends unquoted DATA', () => {
  const out=runApplicationBasic('10 DATA &HFF,&B1010\n20 DATA NAME:REM comment\n30 READ A,B,C$:PRINT A;B;C$');
  assert.match(out,/255\s+10\s+NAME/);assert.doesNotMatch(out,/ERROR/);
});

test('LOCATE preserves omitted coordinates and accepts cursor visibility', () => {
  const positions=[], visibility=[];
  runApplicationBasic('10 LOCATE 4,5:LOCATE ,3:LOCATE 2,,1:PRINT "X"',{
    locate:(x,y)=>positions.push([x,y]),setCursorVisible:v=>visibility.push(v)
  });
  assert.deepEqual(positions,[[4,5],[4,3],[2,3]]);assert.deepEqual(visibility,[true]);
});

test('DATA and RESTORE match the recorded MSX ROM output cases', () => {
  const cases=[
    ['10 DATA "A","B"\n20 READ A$,B$\n30 RESTORE\n40 READ C$\n50 PRINT A$;B$;C$\n60 END','ABA\n'],
    ['10 DATA "A"\n20 DATA "B"\n30 READ A$,B$\n40 RESTORE 20\n50 READ C$\n60 PRINT A$;B$;C$\n70 END','ABB\n'],
    ['10 DATA -1.5,1.5E-3\n20 READ A,B\n30 RESTORE\n40 READ C\n50 PRINT A;B;C\n60 END','-1.5  1.5E-03 -1.5 \n'],
  ];
  for(const [source,expected] of cases)assert.equal(runApplicationBasic(source),expected);
});
