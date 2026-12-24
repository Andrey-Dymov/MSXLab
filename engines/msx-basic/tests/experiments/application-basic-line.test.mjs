import test from 'node:test';
import assert from 'node:assert/strict';
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
function run(source) {
  const machine=createMachine({dialect:'msx'}); machine.initialize(); machine.clearOutput();
  machine.loadText(source);machine.run({maxStatements:1000});return machine;
}
const pixel=(machine,x,y)=>machine.state.msxVideo.pixels()[y*256+x];

test('corpus LINE B draws outline, leaves the interior and positions cursor at endpoint', () => {
  const m=run('10 SCREEN 2:LINE (8,8)-(128,128),15,B:END');
  assert.doesNotMatch(m.getOutput(),/ERROR/);
  for(const [x,y] of [[8,8],[128,8],[8,128],[128,128],[8,50],[50,8]])assert.equal(pixel(m,x,y),15);
  assert.equal(pixel(m,50,50),4);assert.deepEqual(m.state.graphicsCursor,{x:128,y:128});
});
test('corpus LINE BF fills rectangle and respects the selected color', () => {
  const m=run('10 SCREEN 2:LINE (0,2)-(79,102),11,BF:END');
  assert.doesNotMatch(m.getOutput(),/ERROR/);
  for(const [x,y] of [[0,2],[79,2],[0,102],[79,102],[40,50]])assert.equal(pixel(m,x,y),11);
  assert.equal(pixel(m,80,50),4);assert.deepEqual(m.state.graphicsCursor,{x:79,y:102});
});
test('LINE BF stores complete and partial blocks as observed in MSX1 PAL VRAM', () => {
  const m=run('10 SCREEN 2:LINE (8,8)-(25,19),15,BF:END');
  const v=m.state.msxVideo;
  assert.equal(v.read(264),0);assert.equal(v.read(0x2000+264),15);
  assert.equal(v.read(272),0);assert.equal(v.read(0x2000+272),15);
  assert.equal(v.read(280),0xc0);assert.equal(v.read(0x2000+280),0xf4);
});
test('LINE honours current point, STEP, clipping and default foreground', () => {
  const m=run('10 SCREEN 2:PSET(8,8),4:LINE STEP(1,2)-STEP(3,4):END');
  assert.doesNotMatch(m.getOutput(),/ERROR/);assert.equal(pixel(m,9,10),15);assert.equal(pixel(m,12,14),15);
  assert.deepEqual(m.state.graphicsCursor,{x:12,y:14});
  const n=run('10 SCREEN 2:LINE (-3,2)-(3,2),15:END');
  assert.doesNotMatch(n.getOutput(),/ERROR/);assert.equal(pixel(n,0,2),15);assert.equal(pixel(n,3,2),15);
});

test('LINE resolves half-step ties top to bottom, as observed on MSX1 PAL', () => {
  for(const [a,b] of [
    ['(8,8)-(14,11)','(14,11)-(8,8)'],
    ['(14,8)-(8,11)','(8,11)-(14,8)'],
    ['(8,8)-(11,14)','(11,14)-(8,8)'],
    ['(11,8)-(8,14)','(8,14)-(11,8)']
  ]) {
    const forward=run(`10 SCREEN 2:LINE ${a},15:END`);
    const reverse=run(`10 SCREEN 2:LINE ${b},15:END`);
    for(let i=0;i<0x1800;i++) assert.equal(reverse.state.msxVideo.read(i),forward.state.msxVideo.read(i),`${a} / ${b}, ${i}`);
  }
  const reversed=run('10 SCREEN 2:LINE (14,11)-(8,8),15:END');
  assert.deepEqual([264,265,266,267].map(i=>reversed.state.msxVideo.read(i)),[128,96,24,6]);
  assert.deepEqual(reversed.state.graphicsCursor,{x:8,y:8});
});

test('LINE clamps endpoints before drawing but keeps the original cursor, as on MSX1 PAL', () => {
  const clipped=run('10 SCREEN 2:LINE (-3,5)-(5,9),9:END');
  const v=clipped.state.msxVideo;
  assert.deepEqual([5,6,7,256,257].map(i=>v.read(i)),[128,64,48,8,4]);
  const outside=run('10 SCREEN 2:LINE (-10,5)-(-1,9),9:END');
  for(let y=5;y<=9;y++)assert.equal(pixel(outside,0,y),9);
  assert.deepEqual(outside.state.graphicsCursor,{x:-1,y:9});
});

test('LINE B clamps outline corners at the screen edge as on MSX1 PAL',()=>{
 for(const source of ['(-3,5)-(5,9)','(5,9)-(-3,5)']) {
  const m=run(`10 SCREEN 2:LINE ${source},9,B:END`),v=m.state.msxVideo;
  assert.deepEqual([6,7,256].map(i=>v.read(i)),[132,132,132]);
 }
 const outside=run('10 SCREEN 2:LINE (-10,5)-(-1,9),9,B:END'),v=outside.state.msxVideo;
 assert.deepEqual([5,6,7,256,257].map(i=>v.read(i)),[128,128,128,128,128]);
 assert.deepEqual(outside.state.graphicsCursor,{x:-1,y:9});
});

test('LINE BF wholly above screen paints its top edge, as on MSX1 PAL',()=>{
 const m=run('10 SCREEN 2:LINE (3,-10)-(9,-1),9,BF:END'),v=m.state.msxVideo;
 assert.deepEqual([v.read(0),v.read(8)],[31,192]);
 assert.deepEqual([v.read(0x2000),v.read(0x2008)],[148,148]);
 assert.deepEqual(m.state.graphicsCursor,{x:9,y:-1});
});

test('LINE BF wholly outside clamps both corners, as on MSX1 PAL',()=>{
 for(const [coords,point,cursor] of [
  ['(260,5)-(270,9)',[255,7],{x:270,y:9}],
  ['(3,195)-(9,200)',[6,191],{x:9,y:200}],
  ['(-10,5)-(-1,9)',[0,7],{x:-1,y:9}],
  ['(270,9)-(260,5)',[255,7],{x:260,y:5}],
  ['(-10,-10)-(-1,-1)',[0,0],{x:-1,y:-1}]
 ]) {
  const m=run(`10 SCREEN 2:LINE ${coords},9,BF:END`);
  assert.equal(pixel(m,...point),9,coords);
  assert.deepEqual(m.state.graphicsCursor,cursor);
 }
});

test('LINE with omitted colour uses current foreground, including STEP and BF',()=>{
 const m=run('10 SCREEN 2:PSET (16,24),4:COLOR 6,4,4:LINE (16,20)-(21,23)\n20 COLOR 7,4,4:LINE -STEP(6,-3)\n30 COLOR 9,4,4:LINE (10,10)-(14,13),,BF:END');
 assert.doesNotMatch(m.getOutput(),/ERROR/);
 assert.equal(pixel(m,16,20),6);
 assert.equal(pixel(m,27,20),7);
 assert.equal(pixel(m,12,11),9);
 assert.deepEqual(m.state.graphicsCursor,{x:14,y:13});
});
