import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

const kinds=['stop','key','strig','sprite','interval'];
const names={stop:'B',key:'C',strig:'D',sprite:'E',interval:'F'};
const markers={stop:0xc110,key:0xc111,strig:0xc112,sprite:0xc113,interval:0xc114};
const values={stop:0xc120,key:0xc121,strig:0xc122,sprite:0xc123,interval:0xc124};
function permutations(items){
  if(!items.length)return [[]];
  return items.flatMap((item,index)=>permutations(items.filter((_,i)=>i!==index)).map(rest=>[item,...rest]));
}
test('all 120 mixed event orders return through nested INPUT$',()=>{
  for(const order of permutations(kinds)){
    const keys=[],events=[];
    const machine=createMachine({dialect:'msx',readChar:()=>keys.shift()??-1,pollEvents:()=>events.splice(0)});
    machine.initialize();
    const lines=[
      '10 ON STOP GOSUB 100:STOP ON',
      '20 ON KEY GOSUB 200:KEY(1) ON',
      '30 ON STRIG GOSUB 300:STRIG(0) ON',
      '40 ON SPRITE GOSUB 400:SPRITE ON',
      '50 ON INTERVAL=1 GOSUB 500:INTERVAL ON',
      '60 A$=INPUT$(1):POKE &HC130,ASC(A$):END',
      ...kinds.map((kind,i)=>`${100+i*100} POKE &H${markers[kind].toString(16)},1:${names[kind]}$=INPUT$(1):POKE &H${values[kind].toString(16)},ASC(${names[kind]}$):RETURN`),
    ];
    machine.loadText(lines.join('\n'));machine.prepareRun();
    assert.equal(machine.runSlice(100),false);
    for(const kind of order){
      if(kind==='interval')machine.state.msxInterval.advance(1);else events.push({kind,index:0});
      assert.equal(machine.runSlice(100),false);
      assert.equal(machine.state.MEM[markers[kind]],1,`${kind} handler started`);
    }
    for(const kind of [...order].reverse()){
      const ch=names[kind];keys.push(ch);assert.equal(machine.runSlice(100),false);
      assert.equal(machine.state.MEM[values[kind]],ch.charCodeAt(0),`${kind} handler returned`);
    }
    keys.push('A');machine.runSlice(100);assert.equal(machine.state.MEM[0xc130],65);
  }
});
