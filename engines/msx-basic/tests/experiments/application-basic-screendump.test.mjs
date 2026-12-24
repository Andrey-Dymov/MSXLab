import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('SCREENDUMP sends the current text mode to the printer host', () => {
  const pages=[];
  const result=runApplicationBasic('10 SCREEN 1:SCREENDUMP:END',{printScreen:page=>pages.push(page)});
  assert.doesNotMatch(result,/ERROR/);
  assert.deepEqual(pages,[{mode:1}]);
});

test('SCREENDUMP captures current pixels without later VPOKE changes', () => {
  const pages=[];
  const result=runApplicationBasic('10 SCREEN 2:VPOKE 0,128:VPOKE 8192,241:SCREENDUMP:VPOKE 0,0:END',{printScreen:page=>pages.push(page)});
  assert.doesNotMatch(result,/ERROR/);
  assert.equal(pages.length,1);
  assert.equal(pages[0].mode,2); assert.equal(pages[0].width,256); assert.equal(pages[0].height,192);
  assert.equal(pages[0].pixels[0],15); assert.equal(pages[0].pixels[1],1);
});
