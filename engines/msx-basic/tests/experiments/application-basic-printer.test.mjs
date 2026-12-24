import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createVirtualPrinter} from '../../src/experiments/application-basic/virtual-printer.mjs';

test('LPRINT sends text and numbers to printer, not to screen', () => {
  const printer=createVirtualPrinter();
  const output=runApplicationBasic('10 LPRINT "HELLO";42\n20 PRINT "SCREEN":END',{writePrinter:printer.write});
  assert.equal(output,'SCREEN\n');
  assert.equal(printer.download().content,'HELLO 42 \r\n');
  assert.equal(printer.download().name,'printer.txt');
});

test('printer width is independent of the screen and printer position survives LPRINT calls', () => {
  const printer=createVirtualPrinter();
  const output=runApplicationBasic('10 SCREEN 0:WIDTH 40\n20 LPRINT STRING$(80,65);\n30 LPRINT "B"\n40 PRINT "SCREEN":END',{writePrinter:printer.write,printerWidth:80});
  assert.equal(printer.download().content,`${'A'.repeat(80)}\r\nB\r\n`);
  assert.match(output,/SCREEN/);
});

test('80 printable characters are not wrapped by screen WIDTH 40', () => {
  const printer=createVirtualPrinter();
  runApplicationBasic('10 SCREEN 0:WIDTH 40:LPRINT STRING$(80,65):END',{writePrinter:printer.write,printerWidth:80});
  assert.equal(printer.download().content,`${'A'.repeat(80)}\r\n`);
});

test('virtual printer preserves text and image order in exported document', () => {
  const printer=createVirtualPrinter();
  for(const c of '<ONE>')printer.write(c.charCodeAt(0));
  printer.addImage('data:image/png;base64,AA==');
  printer.addText('TWO');
  const file=printer.download();
  assert.equal(file.name,'printer.html');
  assert.match(file.content,/&lt;ONE&gt;<\/pre>\s*<img[^>]+>\s*<pre>TWO<\/pre>/);
  printer.clear(); assert.deepEqual(printer.entries(),[]);
});

test('printer keeps alternating text and screenshots in order', () => {
  const printer=createVirtualPrinter();
  printer.addText(' First \r\n');
  printer.addImage('data:image/png;base64,AA==');
  for(const c of ' Next ') printer.write(c.charCodeAt(0));
  printer.addImage('data:image/png;base64,AQ==');
  printer.addText(' Last');
  assert.deepEqual(printer.entries().map(block=>block.type),['text','image','text','image','text']);
  assert.match(printer.download().content,/<pre> First \r\n<\/pre>\s*<img[^>]+>\s*<pre> Next <\/pre>\s*<img[^>]+>\s*<pre> Last<\/pre>/);
});
