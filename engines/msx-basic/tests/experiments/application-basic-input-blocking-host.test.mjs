import test from 'node:test';
import assert from 'node:assert/strict';
import {Worker} from 'node:worker_threads';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
test('blocking host supplies only missing INPUT$ characters',()=>{
  const buffered=['A'],blocking=['B','C'];let calls=0;
  const result=runApplicationBasic('10 A$=INPUT$(3):PRINT A$:END',{readChar:()=>buffered.shift()??-1,readCharBlocking:()=>{calls++;return blocking.shift()??-1;}});
  assert.equal(result,'ABC\n');assert.equal(calls,2);
});
test('unavailable blocking host returns without looping',()=>{
  let calls=0;assert.throws(()=>runApplicationBasic('10 A$=INPUT$(1):END',{readChar:()=>-1,readCharBlocking:()=>{calls++;return -1;}}),/нет доступных символов/);assert.equal(calls,1);
});
test('INKEY$ never invokes the blocking host',()=>{
  let calls=0;
  assert.equal(runApplicationBasic('10 A$=INKEY$:B$=INPUT$(1):PRINT LEN(A$);B$:END',{readChar:()=>-1,readCharBlocking:()=>{calls++;return 'X';}}).trim(),'0 X');
  assert.equal(calls,1);
});
test('STOP handler INKEY$ does not consume blocking INPUT$ character',()=>{
  let queued=false,sent=false,calls=0;
  const source='10 ON STOP GOSUB 100:STOP ON\n20 B$=INPUT$(1):PRINT LEN(A$);B$:END\n100 A$=INKEY$:RETURN';
  const result=runApplicationBasic(source,{readChar:()=>{if(!sent)queued=true;return -1;},pollEvents:()=>{if(queued&&!sent){sent=true;return [{kind:'stop'}];}return [];},readCharBlocking:()=>{calls++;return 'Z';}});
  assert.equal(result.trim(),'0 Z');assert.equal(calls,1);
});

test('blocking host waits for a character from a worker thread',async()=>{
  const shared=new SharedArrayBuffer(8),cells=new Int32Array(shared);
  const worker=new Worker(`const {workerData}=require('node:worker_threads');const cells=new Int32Array(workerData);setTimeout(()=>{Atomics.store(cells,1,81);Atomics.store(cells,0,1);Atomics.notify(cells,0);},30);`,{eval:true,workerData:shared});
  try {
    const result=runApplicationBasic('10 A$=INPUT$(1):PRINT A$:END',{readChar:()=>-1,readCharBlocking:()=>{const status=Atomics.wait(cells,0,0,2000);if(status==='timed-out')throw new Error('worker timed out');return Atomics.load(cells,1);}});
    assert.equal(result,'Q\n');
  } finally { await worker.terminate(); }
});
