import test from 'node:test';
import assert from 'node:assert/strict';
import {LIST} from '../../src/experiments/application-basic/port6502/list.mjs';
import {TOKENS} from '../../src/experiments/application-basic/port6502/tables.mjs';

function fixture({start=0,end=0,dash=false}={}) {
  const s={MEM:new Uint8Array(65536),B:{LOWTR:0x1000,LINNUM:0},A:0,C:false,Z:true};
  function line(at,next,num,bytes){s.MEM[at]=next&255;s.MEM[at+1]=next>>8;s.MEM[at+2]=num&255;s.MEM[at+3]=num>>8;s.MEM.set(bytes,at+4);}
  line(0x1000,0x1010,10,[TOKENS.PRINTK,32,49,TOKENS.PLUSTK,49,0]);
  line(0x1010,0x1020,20,[TOKENS.ENDTK,0]);
  let output='', calls=0;
  const host={LINGET(){s.B.LINNUM=calls++?end:start;s.Z=true},FNDLIN(){if(start>10)s.B.LOWTR=0x1010},CHRGOT(){s.Z=!dash;s.A=dash?TOKENS.MINUTK:0},CHRGET(){s.Z=true},SNERR(){throw Error('SYNTAX')},ISCNTC(){},CRDO(){output+='\n'},out_uint(n){output+=n},OUTDO(n){output+=String.fromCharCode(n)},outs(t){output+=t}};
  return {s,host,get output(){return output}};
}
test('LIST expands stored tokens and traverses linked program lines',()=>{
  const f=fixture();LIST(f.s,f.host);
  assert.equal(f.output,'\n10 PRINT 1+1\n20 END');assert.equal(f.s.B.LOWTR,0x1020);
});
test('LIST selects an inclusive range and stops at later line',()=>{
  const f=fixture({start:10,end:10,dash:true}); LIST(f.s,f.host);
  assert.equal(f.output,'\n10 PRINT 1+1\n');
});
test('LIST expands high-bit bytes and rejects malformed syntax',()=>{
  const f=fixture();f.s.MEM[0x1004]=255;LIST(f.s,f.host);assert.ok(f.output.startsWith('\n10 \x7f'));
  const g=fixture({dash:true});g.host.LINGET=()=>{g.s.Z=false};g.host.SNERR=()=>{throw Error('SYNTAX')};assert.throws(()=>LIST(g.s,g.host),/SYNTAX/);
});
