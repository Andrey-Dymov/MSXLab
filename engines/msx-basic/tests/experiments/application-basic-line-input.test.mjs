import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

test('LINE INPUT# reads whole lines, including commas and empty lines', () => {
  const files=createBrowserFiles(); files.writeFile('TEST.TXT','A,B\r\n\r\nC D\r\n');
  const code='10 OPEN "TEST.TXT" FOR INPUT AS #1\n20 LINE INPUT #1,A$\n30 LINE INPUT #1,B$\n40 LINE INPUT #1,C$\n50 PRINT "[";A$;"][";B$;"][";C$;"]"\n60 CLOSE #1:END';
  assert.equal(runApplicationBasic(code,files),'[A,B][][C D]\n');
});

test('LINE INPUT# rejects a numeric target', () => {
  const files=createBrowserFiles();files.writeFile('TEST.TXT','ABC\n');
  assert.match(runApplicationBasic('10 OPEN "TEST.TXT" FOR INPUT AS #1\n20 LINE INPUT #1,A',files),/TM ERROR/);
});
