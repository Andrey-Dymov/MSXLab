import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
for(const name of ['PRINT_INPUT','INPUT_OUTPUT','LINE_OUTPUT']){
 const files=createBrowserFiles();files.writeFile('T.DAT','A\r\n');
 const open=name==='PRINT_INPUT'?'OPEN "T.DAT" FOR INPUT AS #1':'OPEN "OUT.DAT" FOR OUTPUT AS #1';
 const command=name==='PRINT_INPUT'?'PRINT #1,"A"':name==='INPUT_OUTPUT'?'INPUT #1,A$':'LINE INPUT #1,A$';
 const source=`10 ON ERROR GOTO 100\n20 ${open}\n30 ${command}\n40 PRINT "OK":END\n100 PRINT ERR;ERL:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source,files)}));
}
