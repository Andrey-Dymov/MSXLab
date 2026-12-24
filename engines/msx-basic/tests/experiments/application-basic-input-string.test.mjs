import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';

test('INPUT$ reads requested bytes from the selected sequential file', () => {
  const files=createBrowserFiles(); files.writeFile('TEST.TXT','ABC');
  const program='10 OPEN "TEST.TXT" FOR INPUT AS #1\n20 A$=INPUT$(1,#1):B$=INPUT$(2,1)\n30 PRINT A$;B$;EOF(1)\n40 CLOSE #1:END';
  assert.equal(runApplicationBasic(program,files),'ABC-1 \n');
});

test('INPUT$ reports an unavailable channel or insufficient data', () => {
  assert.match(runApplicationBasic('10 PRINT INPUT$(1,#1)'),/ERROR/);
  const files=createBrowserFiles(); files.writeFile('TEST.TXT','A');
  assert.match(runApplicationBasic('10 OPEN "TEST.TXT" FOR INPUT AS #1\n20 PRINT INPUT$(2,#1)',files),/ERROR/);
});
