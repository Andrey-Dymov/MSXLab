import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { resumeFileChannelAfterHook } from '../../src/rom/file-channel-hook-return.mjs';
test('returned disk hook proceeds to internal error without popping stack',()=>{const m=new Memory(),s={pc:0x6a96,sp:0xf000,a:23,f:255,hl:0x1234};assert.deepEqual(resumeFileChannelAfterHook(m,s),{...s,pc:0x6e80});});
test('returned SETF hook resumes original caller, including stack wrap',()=>{const m=new Memory();m.write(0xffff,0x34);m.write(0,0x12);const s={pc:0x6ab6,sp:0xffff,a:12,f:42};assert.deepEqual(resumeFileChannelAfterHook(m,s),{...s,pc:0x1234,sp:1});});
test('unexpected continuation is rejected',()=>assert.throws(()=>resumeFileChannelAfterHook(new Memory(),{pc:0,sp:0}),RangeError));
