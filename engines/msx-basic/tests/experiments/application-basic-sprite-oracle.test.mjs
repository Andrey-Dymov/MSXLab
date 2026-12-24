import test from 'node:test';
import assert from 'node:assert/strict';
import { createMsxVideo } from '../../src/experiments/application-basic/port6502/msx-video.mjs';

// Captured from WebMSX 6.0.8 MSX1E TMS9918 renderSpritesLineMode1, directly
// rendering all 192 active lines with the Z80 paused. This checks patterns,
// 8/16 pixel sprites, magnification, transparent colours, clipping and four
// sprites per line; it does not exercise timing or a BASIC event handler.
test('sprite collision matches 128 WebMSX frame snapshots', () => {
  const expected='10101111110010101110001001010001000100110100111101110011110011000111010111111101011100000110011111110100101101101111111010111011';
  let seed=1234567, actual='';
  const rnd=n=>((seed=(Math.imul(seed,1664525)+1013904223)>>>0)%n);
  for(let mode=0;mode<4;mode++) for(let n=0;n<32;n++) {
    const y=[0,5,10,188,191,209,224,239,254,255][rnd(10)];
    const x=[0,1,7,30,128,250,255][rnd(7)];
    const sprites=[];
    for(let i=0, count=2+rnd(5);i<count;i++) sprites.push([
      (y+(i?rnd(5):0))&255, (x+(i?rnd(6):0))&255,
      rnd(4), [0,1,3,7,0x80,0x83][rnd(6)]
    ]);
    const pattern=Array.from({length:64},()=>rnd(256));
    const video=createMsxVideo(); video.screen2(mode);
    pattern.forEach((value,i)=>video.write(0x3800+i,value));
    sprites.forEach((sprite,i)=>sprite.forEach((value,j)=>video.write(0x1b00+i*4+j,value)));
    actual+=video.hasSpriteCollision()?'1':'0';
  }
  assert.equal(actual,expected);
});
