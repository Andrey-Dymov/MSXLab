import test from 'node:test';
import assert from 'node:assert/strict';
import {createMsxVideo} from '../../src/experiments/application-basic/port6502/msx-video.mjs';
function scene(sprites) {
 const v=createMsxVideo();v.screenText(1,new Uint8Array(2048),32,3);
 for(let i=0;i<32;i++)v.write(0x3800+i,255);
 sprites.forEach((s,i)=>s.forEach((b,j)=>v.write(0x1b00+i*4+j,b)));
 v.write(0x1b00+sprites.length*4,208);return v;
}
test('SCREEN 1 magnified sprite layer matches selected PAL edge and overlap cases',()=>{
 let v=scene([[20,10,0,6],[24,18,0,15]]),p=v.spritePixels();
 assert.equal(p[21*256+10],6);assert.equal(p[25*256+18],6);assert.equal(p[25*256+42],15);
 assert.equal(p[20*256+10],255);assert.equal(v.hasSpriteCollision(),true);
 v=scene([[0,2,0,134]]);p=v.spritePixels();assert.equal(p[1*256],6);assert.equal(p[1*256+1],6);assert.equal(p[1*256+2],255);
 v=scene([[188,250,0,6]]);p=v.spritePixels();assert.equal(p[189*256+250],6);assert.equal(p[191*256+255],6);assert.equal(p[188*256+250],255);
});
