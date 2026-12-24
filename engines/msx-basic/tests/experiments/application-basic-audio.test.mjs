import test from 'node:test';
import assert from 'node:assert/strict';
import { createBrowserAudio } from '../../src/experiments/application-basic/browser-audio.mjs';
import { createMsxMusic } from '../../src/experiments/application-basic/port6502/msx-music.mjs';
import {runApplicationBasicAsync} from '../../src/experiments/application-basic/runtime.mjs';
class FakeAudioContext {
  static current;
  constructor(){FakeAudioContext.current=this;this.currentTime=10;this.destination={};this.gains=[];this.oscillators=[];}
  createOscillator(){const osc={frequency:{setValueAtTime(){}},connect(){},start(t){this.started=t},stop(t){this.stopped=t}};this.oscillators.push(osc);return osc;}
  createGain(){const changes=[];const gain={changes,gain:{setValueAtTime:(value,time)=>changes.push([value,time])},connect(){}};this.gains.push(gain);return gain;}
}
test('envelope changes volume during a note and channels are independently queued', () => {
  const audio=createBrowserAudio(FakeAudioContext), events=[{channel:0,start:0,duration:1,frequency:440,volume:8,envelopeEnabled:true,envelope:0,period:10000},{channel:1,start:0,duration:.5,frequency:880,volume:8,envelopeEnabled:false}];
  events.channelDurations=[1,.5,0];audio.play(events);
  assert.ok(FakeAudioContext.current.gains[0].changes.length>3);
  assert.equal(FakeAudioContext.current.oscillators[0].started,10);
  assert.equal(FakeAudioContext.current.oscillators[1].started,10);
});
test('BEEP uses the measured PSG level and approximately 45 ms duration', () => {
  createBrowserAudio(FakeAudioContext).beep(createMsxMusic().beep());
  const ctx=FakeAudioContext.current;
  assert.ok(Math.abs((ctx.oscillators[0].stopped-ctx.oscillators[0].started)-0.045)<1e-12);
  assert.equal(ctx.gains[0].changes[0][0],0.045/16);
});
test('BEEP waits cooperatively before the next BASIC statement', async () => {
  for(const source of ['10 BEEP:PRINT 1:END','BEEP:PRINT 1']) {
    let time=0, beepAt=-1, printAt=-1;
    const result=await runApplicationBasicAsync(source,{
      beep(){beepAt=time;}, writeChar(ch){if(ch===49&&printAt<0)printAt=time;},
    },{now:()=>time,yieldControl:async()=>{time+=10;}});
    assert.match(result,/1/);assert.equal(beepAt,0);assert.ok(printAt-beepAt>=45,source);
  }
});

test('BEEP wait remains cancellable', async () => {
  let time=0; const controller=new AbortController();
  await assert.rejects(runApplicationBasicAsync('10 BEEP:PRINT 1:END',{}, {
    signal:controller.signal,now:()=>time,yieldControl:async()=>{time+=10;if(time===20)controller.abort();},
  }),{name:'AbortError'});
});
test('successive and conditional BEEPs each wait without losing control flow', async () => {
  let time=0; const beeps=[];
  const result=await runApplicationBasicAsync('10 IF 1 THEN BEEP:BEEP:PRINT 7:END',{
    beep(){beeps.push(time);},
  },{now:()=>time,yieldControl:async()=>{time+=15;}});
  assert.deepEqual(beeps,[0,45]);assert.match(result,/7/);assert.ok(time>=90);
  assert.equal(await runApplicationBasicAsync('BEEP',{}, {now:()=>time,yieldControl:async()=>{time+=15;}}),'');
});
test('BEEP resumes inside nested GOSUB and FOR and preserves the BASIC stack', async () => {
  let time=0; const beeps=[];
  const source='10 A=0:FOR I=1 TO 2:GOSUB 100:NEXT I:PRINT A:END\n100 A=A+1:BEEP:RETURN';
  const result=await runApplicationBasicAsync(source,{beep(){beeps.push(time);}}, {now:()=>time,yieldControl:async()=>{time+=15;}});
  assert.deepEqual(beeps,[0,45]);assert.match(result,/2/);
});

test('BEEP in a sprite handler resumes correctly on subsequent frames', async () => {
  let time=0, yields=0;
  const source='10 A=0:SCREEN 2:ON SPRITE GOSUB 100:SPRITE ON\n'+
    '20 VPOKE 14336,255:PUT SPRITE 0,(10,10),3,0:PUT SPRITE 1,(10,10),3,0\n'+
    '30 IF A>=2 THEN PRINT A:END\n40 GOTO 30\n100 A=A+1:IF A=2 THEN SPRITE OFF\n110 BEEP:RETURN';
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,sliceSize:12,yieldControl:async()=>{
    if(++yields>100)throw Error('sprite handler did not return');time+=20;
  }});
  assert.match(result,/2/);
});
