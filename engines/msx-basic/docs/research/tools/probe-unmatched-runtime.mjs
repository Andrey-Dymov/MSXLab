// Diagnostic: prepared states only. Does not run WebMSX or prove reachability.
import { readFile } from 'node:fs/promises';
import { createHash } from 'node:crypto';
import assert from 'node:assert/strict';
import { Memory } from '../../../src/core/memory.mjs';
import { BasicRuntimeBoundaryError, runBasicProgram } from '../../../src/rom/basic-program-runtime.mjs';

if (!process.env.MSX_BASIC_ROM_PATH) throw new Error('Set MSX_BASIC_ROM_PATH');
const rom=await readFile(process.env.MSX_BASIC_ROM_PATH);
assert.equal(createHash('sha1').update(rom).digest('hex'),'e998f0c441f4f1800ef44e42cd1659150206cf79');
const csv=await readFile(new URL('../unmatched-basic-entries.csv',import.meta.url),'utf8');
const entries=csv.split('\n').slice(1).filter(Boolean).map(line=>{
  const match=/^\$([0-9A-F]{4}),/.exec(line);assert.ok(match,`Bad row ${line.slice(0,40)}`);return parseInt(match[1],16);
});
assert.equal(entries.length,50);assert.equal(new Set(entries).size,50);
for(const pc of entries){
  const memory=new Memory();memory.buffer(0,0x8000).set(rom);memory.write(0xf000,0x23);memory.write(0xf001,0xc1);
  assert.throws(()=>runBasicProgram(memory,{pc,sp:0xf000,hl:0xe100,de:0xe200,bc:0x1234,a:0,f:0},{maxSteps:30}),
    error=>error instanceof BasicRuntimeBoundaryError && error.pc===pc,`Unexpected runtime behavior at $${pc.toString(16)}`);
}
console.log('50 prepared entries stop at their own address in runBasicProgram; no WebMSX or end-to-end execution');
