import test from 'node:test';
import assert from 'node:assert/strict';
import { createExpressionFunctions } from '../../src/experiments/application-basic/port6502/expr.mjs';

function setup(bytes) {
  const MEM=new Uint8Array(65536), B={TXTPTR:0x100,VARTAB:0x1000,ARYTAB:0x1000,STREND:0x1000,FRETOP:0x9000,FAC:0,ARG:0};
  MEM.set([...bytes,0],B.TXTPTR);
  const ctx={MEM,B,A:0,X:0,Y:0,services:{}};
  Object.assign(ctx.services, {
    CHRGOT:()=>MEM[B.TXTPTR], CHRGET:()=>MEM[++B.TXTPTR], REASON(){}, GETSPA(){ B.FRESPC=0x8000; }, GARBA2(){},
    SNERR(){throw Error('syntax');},ERROR(){throw Error(`error ${ctx.X}`);},FCERR(){throw Error('FC');},OMERR(){throw Error('OM');},OUTSPC(){},outs(){},FUNDSP:[],
  });
  return {ctx,fn:createExpressionFunctions(ctx)};
}
test('expression parser respects token precedence and signed 16-bit boolean operations', () => {
  let {fn}=setup([49,169,50,171,51]); assert.equal(fn.FRMEVL_C(),7);
  ({fn}=setup([50,173,51,173,50])); assert.equal(fn.FRMEVL_C(),512);
  ({fn}=setup([49,55,53,174,55])); assert.equal(fn.FRMEVL_C(),7);
  ({fn}=setup([49,172,48])); assert.throws(()=>fn.FRMEVL_C(),/error 20/);
});
test('numeric and string variables use a shared C-style memory table', () => {
  const {ctx,fn}=setup([65,37]); const v=fn.expr_parse_any_lvalue(); assert.deepEqual(v,{address:0x1002,type:1});
  fn.expr_store_variable(v.address,true,9.8); assert.equal(new DataView(ctx.MEM.buffer).getFloat64(v.address,true),9);
  ctx.B.TXTPTR=0x200; ctx.MEM.set([65,37,0],0x200); assert.equal(fn.FRMEVL_C(),9);
  ctx.B.TXTPTR=0x210; ctx.MEM.set([66,36,0],0x210); const str=fn.expr_parse_any_lvalue();
  fn.expr_store_string(str.address,Uint8Array.of(72,73)); ctx.B.TXTPTR=0x210;
  assert.deepEqual([...fn.expr_string_value()],[72,73]);
});
test('string comparison and substring are parsed from tokens', () => {
  let {fn}=setup([34,65,34,177,34,65,34]); assert.equal(fn.FRMEVL_C(),-1);
  ({fn}=setup([199,40,34,65,66,67,34,44,50,41])); assert.deepEqual([...fn.expr_string_value()],[65,66]);
});
