import { test } from 'node:test';
import assert from 'node:assert/strict';
import { Memory } from '../../src/core/memory.mjs';
import { selectBasicKeywordTable } from '../../src/rom/basic-keyword-table-start.mjs';
test('loads the list pointer for initial letter from ROM table',()=>{const m=new Memory();m.write(0x3a3e,0x34);m.write(0x3a3f,0x12);m.write(0xf000,0x00);m.write(0xf001,0xe1);const s=selectBasicKeywordTable(m,{a:65,f:0,bc:0,de:0,hl:0,sp:0xf000});assert.equal(s.de,0x1234);assert.equal(s.hl,0xe101);assert.equal(s.pc,0x4366);assert.deepEqual([m.read(0xf000),m.read(0xf001)],[1,0xe1]);});
