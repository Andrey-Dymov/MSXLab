import test from 'node:test';
import assert from 'node:assert/strict';
import {classifyDiagnostic} from './application-basic-corpus-diagnostic.mjs';
const offset=x=>x;
test('CALL TURBO ON identifies CALL while retaining ON as the location hint',()=>{
 const result=classifyDiagnostic([{name:'CALL',at:1},{name:'TURBO',at:6},{name:'ON',at:12}],12,offset);
 assert.deepEqual(result,{statement:'CALL',nearError:'ON',location:'statement',suspected:'CALL'});
});
test('ordinary statement diagnosis keeps the position-based candidate',()=>{
 assert.equal(classifyDiagnostic([{name:'IF',at:1},{name:'PRINT',at:8}],9,offset).suspected,'PRINT');
 assert.equal(classifyDiagnostic([],0,offset).statement,'UNKNOWN');
});

test('underscore at the beginning is CALL even when its name contains COLOR',()=>{
 const offset=x=>x;
 const result=classifyDiagnostic([{name:'COLOR',at:3}],0,offset,{extensionShorthand:true});
 assert.deepEqual(result,{statement:'CALL',nearError:null,location:'statement',suspected:'CALL'});
 assert.equal(classifyDiagnostic([{name:'COLOR',at:1}],5,offset).suspected,'COLOR');
});

import {classifySourceHint} from './application-basic-corpus-diagnostic.mjs';
test('source hints classify only narrowly supported high-line and typed assignments',()=>{
 assert.equal(classifySourceHint({stage:'load',code:'SN',inputLine:'65500 POKE 1,2'}).inputLineNumber,65500);
 assert.equal(classifySourceHint({stage:'load',code:'SN',inputLine:'100 PRINT 65500'}),null);
 assert.equal(classifySourceHint({stage:'run',code:'SN',line:60,source:'60 A!=30'}).suffix,'!');
 assert.equal(classifySourceHint({stage:'run',code:'SN',line:60,source:'60 PRINT "A!=30"'}),null);
 assert.equal(classifySourceHint({stage:'run',code:'FD',line:60,source:'60 A!=30'}),null);
});
