import test from 'node:test';
import assert from 'node:assert/strict';
import { createMsxMusic } from '../../src/experiments/application-basic/port6502/msx-music.mjs';
import { createMachine } from '../../src/experiments/application-basic/port6502/machine.mjs';
import { runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';

test('BEEP resets PLAY defaults and provides the MSX1 pitch', () => {
  const music=createMsxMusic(); music.play(['T240O5L8']);
  const beep=music.beep(); assert.equal(beep.frequency,112005/85); assert.equal(beep.duration,0.045); assert.equal(beep.volume,7);
  const [note]=music.play(['A']); assert.equal(note.frequency,112005/254); assert.equal(note.duration,0.5);
});
test('MML tracks notes, pauses, dotted lengths and independent channels', () => {
  const notes=createMsxMusic().play(['T120O4L4AR8C.','O5L8A']);
  assert.equal(notes.length,3); assert.equal(notes[0].frequency,112005/254);
  assert.equal(notes[1].start,0.74); assert.equal(notes[1].duration,0.76);
  assert.equal(notes[2].frequency,112005/127); assert.equal(notes[2].start,0);
});
test('PLAY reports invalid and unsupported commands and retains prior channel state', () => {
  const music=createMsxMusic(); music.play(['T240']);
  assert.throws(()=>music.play(['T1']),/недопустимый/);
  assert.throws(()=>music.play(['Q4']),/не поддерживается/);
  assert.equal(music.play(['A'])[0].duration,0.24);
});
test('BASIC BEEP and PLAY forward events to host', () => {
  const events=[];
  runApplicationBasic('10 BEEP:PLAY "T120O4A","O5A"',{beep:e=>events.push(e),playMusic:e=>events.push(e)});
  assert.equal(events[0].frequency,112005/85); assert.equal(events[1].length,2);
});

test('PLAY permits skipped channels but rejects a trailing comma', () => {
  let received;
  runApplicationBasic('10 PLAY ,,"A"',{playMusic:e=>{received=e;}});
  assert.equal(received[0].channel,2);
  assert.match(runApplicationBasic('10 PLAY "A",'), /SN ERROR/);
});

test('numbered notes and accidentals match recorded MSX ROM packets', () => {
  const music=createMsxMusic(); const notes=music.play(['O1C#N1N0N36']);
  assert.equal(notes.length,3); assert.ok(Math.abs(notes[0].frequency-notes[1].frequency)<1e-8);
  assert.equal(notes[2].start,1.1);
  for (const [a,b] of [['E#','F'],['F-','E'],['B#','C'],['C-','B']]) {
    const [left,right]=createMsxMusic().play([`O4${a}${b}`]);
    assert.equal(left.frequency,right.frequency);
  }
});

test('PLAY expands string macros and variable parameters', () => {
  let notes;
  runApplicationBasic('10 A$="O4A":T%=240:PLAY "T=T%;XA$;"',{playMusic:e=>notes=e});
  assert.equal(notes.length,1);assert.equal(notes[0].frequency,112005/254);assert.equal(notes[0].duration,0.24);
});
test('PLAY limits each macro string, not the combined expansion', () => {
  const music=createMsxMusic({resolveVariable:name=>name==='A$'?'O1'.repeat(100):undefined});
  const notes=music.play(['XA$;XA$;A']);
  assert.equal(notes.length,1); assert.equal(notes[0].frequency,112005/2034);
  assert.throws(()=>music.play(['O1'.repeat(128)]),/длиннее 255/);
});
test('PLAY resumes after nested X macros and numeric substitutions', () => {
  const values={'A$':'XB$;C','B$':'D','T%':240};
  const notes=createMsxMusic({resolveVariable:name=>values[name]}).play(['T=T%;XA$;E']);
  assert.equal(notes.length,3); assert.ok(notes[0].frequency>notes[1].frequency);
  assert.ok(notes[2].frequency>notes[0].frequency); assert.equal(notes[0].duration,0.24);
});
test('PLAY resolves numeric and string array elements and continues executing', () => {
  let notes;
  const source='10 A(1,2)=8:A$(1)="D"\n20 PLAY "L=A(1,2);XA$(1);C"\n30 PRINT 7:END';
  assert.equal(runApplicationBasic(source,{playMusic:e=>notes=e}),' 7 \n');
  assert.equal(notes.length,2); assert.equal(notes[0].duration,0.24);
  assert.ok(notes[0].frequency>notes[1].frequency);
});
test('PLAY preserves the direct-mode command buffer when resolving an array', () => {
  let notes; const machine=createMachine({dialect:'msx',playMusic:e=>notes=e});
  machine.initialize(); machine.processLine('A(1)=8'); machine.clearOutput();
  machine.processLine('PLAY "L=A(1);C":PRINT 7');
  assert.equal(machine.getOutput(),' 7 \r\n'); assert.equal(notes[0].duration,0.24);
});
test('PLAY numeric macro ignores text after a variable until semicolon', () => {
  let notes;
  assert.equal(runApplicationBasic('10 A=7:PLAY "L=A+1;C":PRINT 7:END',{playMusic:e=>notes=e}),' 7 \n');
  assert.equal(notes[0].duration,0.28);
});
test('PLAY handles nested subscripts and ignores a tail containing other parentheses', () => {
  let notes;
  const source='10 A(2)=8:B(1)=2:A$(1)="D"\n20 PLAY "L=A(B(1))+B(1);XA$(1)+TAIL;C"\n30 PRINT 7:END';
  assert.equal(runApplicationBasic(source,{playMusic:e=>notes=e}),' 7 \n');
  assert.equal(notes.length,2); assert.equal(notes[0].duration,0.24);
  assert.ok(notes[0].frequency>notes[1].frequency);
});
test('PLAY macro subscripts remain raw and reject BASIC operator tokens', () => {
  assert.match(runApplicationBasic('10 A(2)=8:I=1:PLAY "L=A(I+1);C"'),/SN ERROR/);
  assert.match(runApplicationBasic('10 A$(2)="D":I=1:PLAY "XA$(I+1);C"'),/SN ERROR/);
});
test('PLAY refuses recursively defined macros', () => {
  const music=createMsxMusic({resolveVariable:()=> 'XA$;'});
  assert.throws(()=>music.play(['XA$;']),/вложенность/);
});

test('MML envelope and fixed volume state follows the selected channel', () => {
  const music=createMsxMusic(); const notes=music.play(['S0M10000AV5A']);
  assert.equal(notes[0].envelopeEnabled,true);assert.equal(notes[0].period,10000);
  assert.equal(notes[1].envelopeEnabled,false);assert.equal(notes[1].volume,5);
});

test('omitted PLAY parameters use ROM defaults rather than the previous value', () => {
  const music=createMsxMusic();
  const [note]=music.play(['T240TO5OL16LV12VA']);
  assert.equal(note.duration,0.5); assert.equal(note.frequency,112005/254); assert.equal(note.volume,8);
  const [env]=music.play(['S5SMA']);
  assert.equal(env.envelope,1); assert.equal(env.period,255); assert.equal(env.envelopeEnabled,true);
});

test('N0 and very short notes are at least five PAL interrupt ticks', () => {
  for (const tempo of [32,120,240]) {
    const [note]=createMsxMusic().play([`T${tempo}N0..A`]);
    assert.equal(note.start,tempo===32?0.14:0.1);
  }
  assert.equal(createMsxMusic().play(['T240C64'])[0].duration,0.1);
});

test('M selects envelope period but does not enable envelope volume by itself', () => {
  const [fixed]=createMsxMusic().play(['M10000A']);
  assert.equal(fixed.period,10000); assert.equal(fixed.envelopeEnabled,false);
  const [env]=createMsxMusic().play(['M10000S0A']);
  assert.equal(env.envelopeEnabled,true);
});
