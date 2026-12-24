// Read-only diagnosis of INPUT# with synthetic and archived record data.
import {execFileSync} from 'node:child_process';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';

const original=execFileSync('unzip',['-p','context/programs-msx-basic/plattysoft-msx.zip','MSX-develop/tests/record.dat']);
const cases=[['numbers',new TextEncoder().encode('10,20\r\n')],['nonnumeric',new TextEncoder().encode('10,20,ABC\r\n')],['record.dat',original]];
for(const [name,data] of cases){
 const files=createBrowserFiles(); files.importFile('record.dat',data);
 const source=['10 ON ERROR GOTO 100','20 OPEN "record.dat" FOR INPUT AS #1','30 FOR I=0 TO 511','40 INPUT #1,V','50 PRINT I;V','60 NEXT I','70 END','100 PRINT "ERROR";ERR;ERL;I:END'].join('\n');
 const result=runApplicationBasic(source,files);
 console.log(JSON.stringify({name,bytes:data.length,result}));
}
