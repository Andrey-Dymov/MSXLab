import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
const files=createBrowserFiles();files.writeFile('LEVEL.DAT','10,20\r\n');
// MAXFILES=2 is required by the PAL probe; this host has no channel limit.
const source='10 ON ERROR GOTO 100\n20 OPEN "LEVEL.DAT" FOR INPUT AS #1:OPEN "LEVEL.DAT" FOR INPUT AS #2\n30 INPUT #1,A:INPUT #2,B:INPUT #1,C:INPUT #2,D\n40 PRINT A;B;C;D:END\n100 PRINT "ERROR";ERR;ERL:END';
console.log(JSON.stringify({output:runApplicationBasic(source,files)}));
