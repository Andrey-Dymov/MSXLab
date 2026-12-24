import test from 'node:test';
import assert from 'node:assert/strict';
import {createMsxPset} from '../../src/experiments/application-basic/port6502/msx-pset.mjs';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
import {createMsxVideo} from '../../src/experiments/application-basic/port6502/msx-video.mjs';
import {TOKENS} from '../../src/experiments/application-basic/port6502/tables.mjs';

function fixture() {
  const video=createMsxVideo();video.screen2(0,15,4,4);
  const state={screenMode:2,colors:[15,4,4],MEM:new Uint8Array(65536)};
  let tokens=[],pos=0,changes=0;
  const services={
    CHRGOT:()=>tokens[pos],CHRGET(){pos++;return tokens[pos];},
    FRMEVL_C(){const v=tokens[pos];if(typeof v!=='number')throw Error('expression');pos++;return v;},
    expr_require_end(){if(tokens[pos]!==0 && tokens[pos]!==58)throw Error('syntax');},
    FCERR(){throw Error('illegal function call');},SNERR(){throw Error('syntax');},
  };
  const pset=createMsxPset({services,state,video,onChange(){changes++;}});
  function run(x,y,{preset=false,color,step=false}={}) {
    tokens=[...(step?[TOKENS.STEPTK]:[]),40,x,44,y,41,...(color===undefined?[]:[44,color]),0];pos=0;
    pset.execute({preset});
  }
  return {run,state,video,get changes(){return changes;}};
}

test('SCREEN 2 PSET writes the pixel mask and preserves the background nibble',()=>{
  const f=fixture();f.run(16,24);const address=3*256+16;
  assert.equal(f.video.read(address),0x80);assert.equal(f.video.read(address+0x2000),0xf4);
  assert.equal(f.state.MEM[0xfcb7],16);assert.equal(f.state.MEM[0xfcb9],24);
  f.run(17,24,{color:6});assert.equal(f.video.read(address),0xc0);assert.equal(f.video.read(address+0x2000),0x64);
});

test('PRESET uses background; an explicit color uses PSET color semantics',()=>{
  const f=fixture(),address=3*256+16;f.run(16,24);f.run(16,24,{preset:true});
  assert.equal(f.video.read(address),0);assert.equal(f.video.read(address+0x2000),0xf4);
  f.run(16,24,{preset:true,color:3});assert.equal(f.video.read(address),0x80);assert.equal(f.video.read(address+0x2000),0x34);
});

test('a full pattern row preserves foreground when replacing its final pixel',()=>{
  const f=fixture(),address=3*256+16;f.video.write(address,0xfe);f.video.write(address+0x2000,0xf4);
  f.run(23,24,{color:2});assert.equal(f.video.read(address),0xfe);assert.equal(f.video.read(address+0x2000),0xf2);
});

test('STEP uses previous graphics coordinates; off-screen pixels leave VRAM intact',()=>{
  const f=fixture();f.run(16,24);f.run(1,1,{step:true});assert.deepEqual(f.state.graphicsCursor,{x:17,y:25});
  const before=f.video.read(3*256+16);f.run(-20,0,{step:true});assert.deepEqual(f.state.graphicsCursor,{x:-3,y:25});
  assert.equal(f.video.read(3*256+16),before);assert.equal(f.state.MEM[0xfcb7],253);assert.equal(f.state.MEM[0xfcb8],255);
});

test('PSET rejects invalid colors and modes',()=>{
  const f=fixture();assert.throws(()=>f.run(0,0,{color:16}),/illegal function call/);
  f.state.screenMode=0;assert.throws(()=>f.run(0,0),/illegal function call/);
});
test('BASIC PSET and PRESET write the SCREEN 2 pattern table',()=>{
  const m=createMachine({dialect:'msx'});m.initialize();
  m.loadText('10 SCREEN 2:PSET (16,24),15:PSET STEP (1,0),15:PRESET (16,24):END');m.run();
  assert.equal(m.state.msxVideo.read(3*256+16),0x40);
  assert.deepEqual(m.state.graphicsCursor,{x:16,y:24});
});
