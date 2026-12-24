// Run explicitly, not part of node --test: compare the JS helpers with the
// host C library under its default C locale. Requires an existing C compiler.
import { mkdtemp, writeFile, rm } from 'node:fs/promises';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { spawnSync } from 'node:child_process';
import { strtod, formatGeneral } from '../c-number.mjs';

const vectors = [
  '0', '-0', '1', '-1', '12.5x', '  0.0001000000  ', '1e', '1e+1', '1e-5',
  '999999999.5', '999999998.5', '1.234567895', '1.234567885', '9.999999995',
  '0.00009999999995', '0.000009999999995', '1e308', '1e309', '-1e309',
  '0x1.8p+3', '0x1.00000000000008p0', '0x.8p-2', 'NaN', 'Infinity',
  '.5', 'abc', '  -12e-2tail', '1.234567890123456789e-200',
];
const source = String.raw`#include <stdio.h>
#include <stdlib.h>
#include <string.h>
int main(void) {
  char line[1024];
  while (fgets(line,sizeof line,stdin)) {
    line[strcspn(line,"\n")] = 0;
    char *end; double v = strtod(line,&end);
    printf("%ld\t%.17g\t%.9g\n", (long)(end-line),v, v == 0 ? 0.0 : v);
  }
  return 0;
}`;
const dir = await mkdtemp(join(tmpdir(), 'basic6502-c-compare-'));
try {
  const cFile=join(dir,'compare.c'), executable=join(dir,'compare');
  await writeFile(cFile,source);
  const compile=spawnSync('cc',['-std=c11','-O2',cFile,'-o',executable],{encoding:'utf8'});
  if(compile.status!==0) throw new Error(`C build failed: ${compile.stderr || compile.error}`);
  const result=spawnSync(executable,[],{input:vectors.join('\n')+'\n',encoding:'utf8'});
  if(result.status!==0) throw new Error(`C execution failed: ${result.stderr || result.error}`);
  const lines=result.stdout.trimEnd().split('\n');
  if(lines.length!==vectors.length) throw new Error('Unexpected number of C results');
  let failures=0;
  for(let i=0;i<vectors.length;i++) {
    const [consumed,number,formatted]=lines[i].split('\t');
    const expected=number==='inf'?Infinity:number==='-inf'?-Infinity:number==='nan'?NaN:Number(number);
    const actual=strtod(vectors[i]);
    const equal=Object.is(actual.value,expected)||(Number.isNaN(actual.value)&&Number.isNaN(expected));
    const actualFormat=formatGeneral(actual.value);
    if(actual.end!==Number(consumed)||!equal||actualFormat!==formatted) {
      failures++;
      process.stdout.write(`${JSON.stringify(vectors[i])}: C=[${consumed}, ${number}, ${formatted}] JS=[${actual.end}, ${actual.value}, ${actualFormat}]\n`);
    }
  }
  process.stdout.write(`${vectors.length-failures}/${vectors.length} векторов совпали\n`);
  process.exitCode=failures?1:0;
} finally { await rm(dir,{recursive:true,force:true}); }
