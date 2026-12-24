import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

test('PRINT evaluates string comparisons as numbers, including boundaries',()=>{
  const out=runApplicationBasic('10 PRINT "A"<"B";"B">"A";"A"<"A";"A"<"A "\n20 END');
  assert.deepEqual(out.match(/-?\d+/g),['-1','-1','0','-1']);
});

test('string comparison in PRINT consumes INKEY$ once',()=>{
  const keys=[65,66];
  const out=runApplicationBasic('10 PRINT INKEY$<"B";INKEY$\n20 END',{readChar:()=>keys.shift()});
  assert.match(out,/-1\s+B/);
  assert.equal(keys.length,0);
});

test('arithmetic with a string in PRINT reports a type mismatch',()=>{
  for (const expression of ['"A"*2','"A"/2','"A"-2','"A"^2'])
    assert.match(runApplicationBasic(`10 PRINT ${expression}\n20 END`), /\?TM ERROR/);
});

test('multiplication and division report MSX numeric overflow',()=>{
  for (const expression of ['1E62*100','1E62/.01','-1E62*100'])
    assert.match(runApplicationBasic(`10 PRINT ${expression}\n20 END`), /Overflow|\?OV ERROR/);
});
