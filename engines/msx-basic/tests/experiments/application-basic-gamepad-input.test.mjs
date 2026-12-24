import test from 'node:test';
import assert from 'node:assert/strict';
import {createGamepadTriggerEvents,gamepadStick,gamepadTrigger} from '../../src/experiments/application-basic/gamepad-input.mjs';

test('standard gamepads expose MSX directions and two triggers per port',()=>{
  const pad=()=>({connected:true,mapping:'standard',axes:[0,0],buttons:Array.from({length:16},()=>({pressed:false}))});
  const a=pad(), b=pad(), navigatorObject={getGamepads:()=>[a,b]};
  a.axes=[0.8,-0.8]; b.buttons[14].pressed=true;b.buttons[13].pressed=true;
  a.buttons[0].pressed=true;b.buttons[1].pressed=true;
  assert.deepEqual([gamepadStick(navigatorObject,1),gamepadStick(navigatorObject,2)],[2,6]);
  assert.deepEqual([1,2,3,4].map(n=>gamepadTrigger(navigatorObject,n)),[true,false,false,true]);
  a.connected=false;b.mapping='';
  assert.equal(gamepadStick(navigatorObject,1),0);assert.equal(gamepadTrigger(navigatorObject,4),false);
});

test('gamepad trigger events are emitted once per press',()=>{
  const pad={connected:true,mapping:'standard',axes:[0,0],buttons:[{pressed:false},{pressed:false}]};
  const poll=createGamepadTriggerEvents({getGamepads:()=>[pad]});
  assert.deepEqual(poll(),[]);pad.buttons[0].pressed=true;
  assert.deepEqual(poll(),[{kind:'strig',index:1}]);assert.deepEqual(poll(),[]);
  pad.buttons[0].pressed=false;assert.deepEqual(poll(),[]);pad.buttons[0].pressed=true;
  assert.deepEqual(poll(),[{kind:'strig',index:1}]);
});
