import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {runApplicationBasicAsync} from '../../src/experiments/application-basic/runtime.mjs';

function setup(tail='C$=INPUT$(1):RETURN') {
  const keys=[],events=[];
  const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});
  machine.initialize();machine.loadText(`10 ON KEY GOSUB 100,200:KEY(1) ON:KEY(2) ON\n20 A$=INPUT$(1):END\n100 B$=INPUT$(1):RETURN\n200 ${tail}`);machine.prepareRun();
  assert.equal(machine.runSlice(100),false);events.push({kind:'key',index:0});assert.equal(machine.runSlice(100),false);
  events.push({kind:'key',index:1});assert.equal(machine.runSlice(100),false);
  return {machine,keys};
}
function assertClean(machine) {
  assert.equal(machine.hasPendingStatement(),false);
  assert.equal(machine.state.msxPendingEventStack.length,0);
  for(const index of [0,1]){machine.state.msxEvents.signal('key',index);assert.equal(machine.state.msxEvents.next('key')?.index,index);machine.state.msxEvents.setMode('key',index,'off');}
}
test('cancel clears all nested INPUT$ frames and active events',()=>{const {machine}=setup();machine.cancelPendingStatement();assertClean(machine);});
test('error in nested event handler clears all frames and events',()=>{const {machine,keys}=setup('C$=INPUT$(1):ERROR 5');keys.push('C');machine.runSlice(100);assertClean(machine);});
test('error while resuming nested expression clears all frames and events',()=>{const {machine,keys}=setup('C=1/ASC(INPUT$(1)):RETURN');keys.push(0);machine.runSlice(100);assertClean(machine);});
test('AbortController interrupts nested INPUT$ in runtime',async()=>{
  const controller=new AbortController(),events=[];let stage=0,output='';
  const source='10 ON KEY GOSUB 100,200:KEY(1) ON:KEY(2) ON\n20 A$=INPUT$(1):END\n100 PRINT "K";:B$=INPUT$(1):RETURN\n200 PRINT "L";:C$=INPUT$(1):RETURN';
  await assert.rejects(runApplicationBasicAsync(source,{readChar:()=>-1,pollEvents:()=>events.splice(0),writeChar:c=>{output+=String.fromCharCode(c);}},{signal:controller.signal,yieldControl:()=>{
    if(stage===0){stage=1;events.push({kind:'key',index:0});}
    else if(stage===1&&output.includes('K')){stage=2;events.push({kind:'key',index:1});}
    else if(stage===2&&output.includes('L')){stage=3;controller.abort();}
    if(stage===0||stage>3)throw new Error('unexpected scheduling');
  }}),error=>error.name==='AbortError');
  assert.equal(stage,3);
});
