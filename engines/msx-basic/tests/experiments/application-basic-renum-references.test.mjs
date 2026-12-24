import test from 'node:test';
import assert from 'node:assert/strict';
import {TOKENS as T} from '../../src/experiments/application-basic/port6502/tables.mjs';
import {rewriteRenumReferences} from '../../src/experiments/application-basic/port6502/msx-renum-references.mjs';
const b=(...items)=>Uint8Array.from(items.flatMap(item=>typeof item==='string'?[...item].map(c=>c.charCodeAt(0)):[item]));

test('RENUM rewrites documented jumps and reports missing references',()=>{
 const input=b(T.ONK,' X ',T.GOTOTK,' 10,20,99:',T.IFK,' A ',T.THENTK,' 20:',T.GOTK,' ',T.TOTK,' 10');
 const result=rewriteRenumReferences(input,new Map([[10,100],[20,200]]));
 assert.deepEqual(result.body,b(T.ONK,' X ',T.GOTOTK,' 100,200,99:',T.IFK,' A ',T.THENTK,' 200:',T.GOTK,' ',T.TOTK,' 100'));
 assert.deepEqual(result.missing,[99]);
});

test('RENUM preserves quoted text, DATA and REM',()=>{
 const input=b(T.PRINTK,' "',T.GOTOTK,'10":',T.DATATK,' 10,20:',T.GOSUTK,' 10:',T.REMTK,' ',T.GOTOTK,'10');
 assert.deepEqual(rewriteRenumReferences(input,new Map([[10,100]])).body,b(T.PRINTK,' "',T.GOTOTK,'10":',T.DATATK,' 10,20:',T.GOSUTK,' 100:',T.REMTK,' ',T.GOTOTK,'10'));
});
