import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasicAsync} from '../../src/experiments/application-basic/runtime.mjs';

const program=mode=>`10 SCREEN 2:VDP(1)=${mode}\n20 FOR I=1 TO 1200:VPOKE 0,1:NEXT I\n30 PRINT "DONE":END`;
async function timed(source,step,extra={}) {
  let time=0;
  const result=await runApplicationBasicAsync(source,{}, {now:()=>time,yieldControl:async()=>{time+=step;},...extra});
  return {time,result};
}

test('visible SCREEN 2 pace uses elapsed time, not display refresh', async () => {
  const a=await timed(program(224),10),b=await timed(program(224),20);
  assert.match(a.result,/DONE/);assert.match(b.result,/DONE/);
  assert.ok(a.time>1000,'visible graphics are paced');
  assert.ok(Math.abs(a.time-b.time)<100,'different refresh intervals have similar elapsed time');
});

test('text and disabled VDP remain fast and explicit budget stays available', async () => {
  const hidden=await timed(program(160),16);
  const text=await timed('10 FOR I=1 TO 1200:A=A+1:NEXT I\n20 PRINT "DONE":END',16);
  const override=await timed(program(224),16,{sliceSize:1000});
  assert.match(hidden.result,/DONE/);assert.match(text.result,/DONE/);assert.match(override.result,/DONE/);
  assert.ok(hidden.time<200);assert.ok(text.time<200);assert.ok(override.time<200);
});

test('paced graphics loop remains cancellable', async () => {
  let time=0;const controller=new AbortController();
  await assert.rejects(runApplicationBasicAsync('10 SCREEN 2\n20 GOTO 20',{}, {
    signal:controller.signal,now:()=>time,
    yieldControl:async()=>{time+=20;if(time>=200)controller.abort();},
  }),{name:'AbortError'});
});
