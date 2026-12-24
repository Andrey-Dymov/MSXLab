import test from 'node:test';
import assert from 'node:assert/strict';
import {createState} from '../../src/experiments/application-basic/port6502/state.mjs';
import {createStatements} from '../../src/experiments/application-basic/port6502/stmt.mjs';
import {TOKENS} from '../../src/experiments/application-basic/port6502/tables.mjs';

test('DATA skips quoted colons and REM skips the rest of the line',()=>{
 const s=createState();s.B.TXTPTR=0x200;s.MEM.set(new TextEncoder().encode('"A:B",3:PRINT'),0x200);const h={CHRGOT(){return s.MEM[s.B.TXTPTR]}};const v=createStatements(s,h);
 v.DATA();assert.equal(s.MEM[s.B.TXTPTR],58);v.REM();assert.equal(s.MEM[s.B.TXTPTR],0);
});
test('GOSUB/RETURN preserve the C stack frame and restore position',()=>{
 const s=createState();s.B.CURLIN=30;s.B.TXTPTR=0x2345;
 const h={LINGET(){s.B.LINNUM=100},expr_require_end(){},GETSTK(){},FNDLIN(){s.B.LOWTR=0x3000;s.C=true},ERROR(){throw Error('ERROR')}};
 const v=createStatements(s,h);v.GOSUB();assert.equal(s.B.TXTPTR,0x2fff);assert.equal(s.SP,250);v.RETURN_();assert.equal(s.B.TXTPTR,0x2345);assert.equal(s.B.CURLIN,30);assert.equal(s.SP,255);
});
test('FOR/NEXT preserves double limit and loops then pops its frame',()=>{
 const s=createState();s.B.CURLIN=10;s.B.TXTPTR=0x2100;const nums=[1,2], tokens=[TOKENS.EQULTK,TOKENS.TOTK,0,0,0];let t=0;
 const h={expr_parse_lvalue(){return {address:0x4000,integer:false}},CHRGOT(){return tokens[t++]??0},CHRGET(){},FRMEVL_C(){return nums.shift()},expr_require_end(){},expr_store_variable(a,i,v){new DataView(s.MEM.buffer).setFloat64(a,v,true)},GETSTK(){},ERROR(){throw Error('ERROR')},SNERR(){throw Error('SYNTAX')}};
 const v=createStatements(s,h);v.FOR_();assert.equal(s.SP,232);s.Z=true;v.NEXT();assert.equal(new DataView(s.MEM.buffer).getFloat64(0x4000,true),2);assert.equal(s.SP,232);v.NEXT();assert.equal(s.SP,255);
});
test('POKE checks the value and writes the addressed byte',()=>{
 const s=createState(), nums=[0x1234,255];let c=0;const h={FRMEVL_C(){return nums.shift()},CHRGOT(){return 44},CHRGET(){c++},expr_require_end(){},FCERR(){throw Error('FC')},SNERR(){throw Error('SYNTAX')}};
 createStatements(s,h).POKE();assert.equal(s.MEM[0x1234],255);assert.equal(c,1);
});
test('READ scans DATA values into numeric and string variables',()=>{
 const s=createState();s.B.TXTTAB=0x1000;s.B.DATPTR=0x0fff;s.MEM[0x1000]=0x20;s.MEM[0x1001]=0x10;s.MEM[0x1002]=10;s.MEM[0x1004]=TOKENS.DATATK;s.MEM.set(new TextEncoder().encode(' 42,"HELLO"'),0x1005);
 const targets=[{address:0x2000,type:0},{address:0x2010,type:2}], stored=[];let n=0;
 const h={expr_parse_any_lvalue(){return targets[n++]},expr_store_variable(a,i,v){stored.push([a,i,v])},expr_store_string(a,b){stored.push([a,new TextDecoder().decode(b)])},CHRGOT(){return n===1?44:0},CHRGET(){},expr_require_end(){},ERROR(){throw Error('ERROR')},SNERR(){throw Error('SYNTAX')}};
 createStatements(s,h).READF();assert.deepEqual(stored,[[0x2000,false,42],[0x2010,'HELLO']]);assert.equal(s.B.DATLIN,10);
});
test('OPEN validates mode and delegates a translated path',()=>{
 const s=createState(), strings=[new TextEncoder().encode('FILE.TXT'),new TextEncoder().encode('OUTPUT')],chars=[44,44];let call;
 const h={FRMEVL_C(){return 2},CHRGOT(){return chars.shift()??0},CHRGET(){},expr_next_is_string(){return true},expr_string_value(){return strings.shift()},expr_require_end(){},io_open_channel(...args){call=args;return true},ERROR(){throw Error('ERROR')},SNERR(){throw Error('SYNTAX')},FCERR(){throw Error('FC')}};
 createStatements(s,h).OPEN();assert.deepEqual(call,[2,'FILE.TXT','wb']);
});
