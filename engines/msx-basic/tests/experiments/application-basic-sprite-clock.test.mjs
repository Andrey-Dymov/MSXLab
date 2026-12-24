import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasicAsync} from '../../src/experiments/application-basic/runtime.mjs';

const setup='10 A=0:SCREEN 2:ON SPRITE GOSUB 100:SPRITE ON\n20 VPOKE 14336,255:PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),3,0\n';

test('a continuing sprite collision can trigger again on later virtual frames', async () => {
  let time=0, yields=0;
  const source=setup+'30 IF A>=3 THEN PRINT A:SPRITE OFF:END\n40 GOTO 30\n100 A=A+1:RETURN';
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:12,yieldControl:async()=>{
    if(++yields>100) throw Error('sprite event did not recur'); time+=20;
  }});
  assert.match(result, /\b3\b/);
  assert.ok(yields>=2);
});

test('SPRITE OFF prevents recurring frame events', async () => {
  let time=0;
  const source=setup+'30 FOR I=1 TO 100:NEXT I\n40 PRINT A:END\n100 A=A+1:SPRITE OFF:RETURN';
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:12,yieldControl:async()=>{time+=20;}});
  assert.match(result, /\b1\b/);
});

test('SPRITE STOP holds a collision until detection is enabled', async () => {
  let time=0;
  const source='10 A=0:SCREEN 2:ON SPRITE GOSUB 100:SPRITE STOP\n'+
    '20 VPOKE 14336,255:PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),3,0\n'+
    '30 FOR I=1 TO 10:NEXT I\n40 PRINT A;:SPRITE ON\n50 PRINT A:END\n100 A=A+1:SPRITE OFF:RETURN';
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:4,yieldControl:async()=>{time+=20;}});
  assert.match(result, /0\s+1/);
});

test('a running collision loop remains cancellable', async () => {
  let time=0, yields=0; const stop=new AbortController();
  const source=setup+'30 GOTO 30\n100 A=A+1:RETURN';
  await assert.rejects(runApplicationBasicAsync(source,{}, {signal:stop.signal,now:()=>time,sliceSize:12,yieldControl:async()=>{
    time+=20; if(++yields===4)stop.abort();
  }}), {name:'AbortError'});
});

test('SCREEN 1 16x16 collision fires once for overlap and not for separated sprites', async () => {
  for(const [second,expected] of [[10,1],[50,0]]) {
    let time=0;
    const source='10 A=0:SCREEN 1,2:ON SPRITE GOSUB 100:SPRITE ON\n'+
      '20 SPRITE$(0)=STRING$(32,255):PUT SPRITE 0,(10,10),3,0\n'+
      `30 PUT SPRITE 1,(${second},10),6,0\n`+
      '40 FOR I=1 TO 100:NEXT I\n50 PRINT A:END\n100 A=A+1:SPRITE OFF:RETURN';
    const out=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:12,yieldControl:async()=>{time+=20;}});
    assert.match(out,new RegExp(`\\b${expected}\\b`));
  }
});
test('SCREEN 1 16x16 continuing collision repeats on later frames', async () => {
  let time=0,yields=0;
  const source='10 A=0:SCREEN 1,2:ON SPRITE GOSUB 100:SPRITE ON\n'+
    '20 SPRITE$(0)=STRING$(32,255):PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),6,0\n'+
    '30 IF A>=3 THEN PRINT A:SPRITE OFF:END\n40 GOTO 30\n100 A=A+1:RETURN';
  const out=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:12,yieldControl:async()=>{
    if(++yields>100)throw Error('SCREEN 1 collision did not recur');time+=20;
  }});
  assert.match(out,/\b3\b/);
});
