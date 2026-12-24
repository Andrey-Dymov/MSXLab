import test from 'node:test';
import assert from 'node:assert/strict';
import { createScreenBuffer } from '../../src/experiments/application-basic/screen-buffer.mjs';
import { rasterText, textCursorForDisplay } from '../../src/experiments/application-basic/text-raster.mjs';
import { runApplicationBasic } from '../../src/experiments/application-basic/runtime.mjs';

test('24 rows, locate and a character after each width boundary', () => {
  for (const width of [32,40,80]) {
    const b=createScreenBuffer(); b.setWidth(width);
    for(let i=0;i<width;i++) b.write(65);
    b.write(66);
    assert.equal(b.rows()[0].length,width); assert.equal(b.rows()[1][0],66);
    b.locate(width-1,23); b.write(67);
    assert.equal(b.rows()[23][width-1],67);
    assert.deepEqual(b.cursor(),{x:0,y:23});
    b.write(68); assert.equal(b.rows().length,24); assert.equal(b.rows()[23][0],68);
  }
});

test('real BASIC PRINT inserts one line break at each width boundary', () => {
  for (const [mode,width] of [[0,40],[0,80],[1,32]]) {
    const b=createScreenBuffer();
    runApplicationBasic(`10 SCREEN ${mode}:WIDTH ${width}:PRINT STRING$(${width},65);"B";:END`, {
      writeChar: byte => b.write(byte), setTextWidth: value => b.setWidth(value), clearScreen: () => b.clear(), locate: (x,y) => b.locate(x,y)
    });
    assert.equal(b.rows()[0].length,width); assert.equal(b.rows()[1][0],66);
    assert.deepEqual(b.cursor(),{x:1,y:1});
  }
});

test('CR/LF after the last column advances only one line, including on row 24', () => {
  const b=createScreenBuffer(); b.setWidth(40); b.locate(0,23);
  for (let i=0;i<40;i++) b.write(65);
  b.write(13); b.write(10); b.write(66);
  assert.equal(b.rows()[22].length,40); assert.equal(b.rows()[23][0],66);
  assert.deepEqual(b.cursor(),{x:1,y:23});
});

test('text pixels use the live pattern and crop rightmost columns only in SCREEN 0', () => {
  const rows=[[65]], readPattern=(code,row)=>code===65 && row===0 ? 0x03 : 0;
  const make=mode=>rasterText({rows, columns:1, mode, readPattern, foreground:[255,255,255], background:[0,0,0]});
  const zero=make(0), one=make(1);
  assert.equal(zero.width,6); assert.equal(one.width,8); assert.equal(one.height,192);
  assert.equal(zero.pixels[5*4],0); assert.equal(one.pixels[6*4],255); assert.equal(one.pixels[7*4],255);
  assert.equal(make(1).pixels[7*4],255);
});

test('busy BASIC hides its cursor by default and respects LOCATE cursor switch', () => {
  const b=createScreenBuffer();
  let visible=false;
  const pick=()=>textCursorForDisplay({running:true,focused:true,visible,cursor:b.cursor()});
  assert.equal(pick(),null);
  runApplicationBasic('10 LOCATE 3,4,1:LOCATE ,,0:LOCATE ,,1:END', {
    locate:(x,y)=>b.locate(x,y),
    setCursorVisible(value) { visible=value; if (!value) assert.equal(pick(),null); }
  });
  assert.deepEqual(pick(),{x:3,y:4});
  assert.equal(textCursorForDisplay({running:true,focused:false,visible,cursor:b.cursor()}),null);
  assert.equal(textCursorForDisplay({running:false,focused:true,visible,cursor:b.cursor()}),null);
});
