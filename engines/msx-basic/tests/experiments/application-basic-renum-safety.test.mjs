import test from 'node:test';
import assert from 'node:assert/strict';
import {TOKENS as T} from '../../src/experiments/application-basic/port6502/tables.mjs';
import {scanRenumUnsupported} from '../../src/experiments/application-basic/port6502/msx-renum-safety.mjs';
const b=(...items)=>Uint8Array.from(items.flatMap(item=>typeof item==='string'?[...item].map(c=>c.charCodeAt(0)):[item]));

test('RENUM preflight reports unclassified targets and computed targets',()=>{
 const issues=scanRenumUnsupported(b(T.RESTOREK,' 20:',T.GOTOTK,' 10',T.PLUSTK,'1:',T.RUNK,' 30'));
 assert.deepEqual(issues.map(x=>x.kind),['unclassified-line-target','computed-line-target','unclassified-line-target']);
});

test('RENUM preflight does not inspect quoted text, DATA or REM',()=>{
 const body=b(T.PRINTK,' "',T.RESTOREK,' 20":',T.DATATK,' ',T.RUNK,' 30:',T.REMTK,' ',T.RETURTK,' 40');
 assert.deepEqual(scanRenumUnsupported(body),[]);
});
