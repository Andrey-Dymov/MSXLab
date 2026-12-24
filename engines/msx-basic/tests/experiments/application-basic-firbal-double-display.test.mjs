// Read-only inspection only. Does not execute FIRBAL or emit its source.
import test from 'node:test';
import assert from 'node:assert/strict';
import {execFileSync} from 'node:child_process';
import {fileURLToPath} from 'node:url';
import {inspectTokenizedProgramForDisplay,decodeTokenizedProgram} from '../../src/experiments/application-basic/tokenized-program.mjs';
import {parseTokenizedContainer} from '../../src/experiments/application-basic/tokenized-container.mjs';

test('local FIRBAL double constants are inspectable without enabling execution',()=>{
 const archive=fileURLToPath(new URL('../../context/programs-msx-basic/plattysoft-msx.zip',import.meta.url));
 const bytes=Uint8Array.from(execFileSync('unzip',['-p',archive,'MSX-develop/oldies/FIRBAL.BAS'],{maxBuffer:1048576}));
 const result=inspectTokenizedProgramForDisplay(bytes);
 assert.equal(result.executable,false);assert.deepEqual(result.originalBytes,bytes);
 assert.throws(()=>decodeTokenizedProgram(bytes),/double-precision/);
 const line=result.lines.find(entry=>entry.number===400);assert.ok(line);
 for(const value of ['3.37268#','5.450199#'])assert.ok(line.text.includes(value),`missing ${value}`);
 const body=parseTokenizedContainer(bytes).lines.find(entry=>entry.number===400).body;
 const positions=[];
 for(const payload of [[65,51,114,104,0,0,0,0],[65,84,80,25,144,0,0,0]]) {
  const sequence=[0x1f,...payload];let found=-1;
  for(let i=0;i<=body.length-sequence.length;i++) if(sequence.every((b,j)=>body[i+j]===b)){assert.equal(found,-1,'double token not unique');found=i;}
  assert.ok(found>=0);positions.push(found);
 }
 console.log(JSON.stringify({status:'display-only',line:400,offsets:positions,values:['3.37268#','5.450199#']}));
});
