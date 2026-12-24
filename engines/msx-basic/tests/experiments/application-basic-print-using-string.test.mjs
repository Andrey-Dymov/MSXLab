import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {createVirtualPrinter} from '../../src/experiments/application-basic/virtual-printer.mjs';

test('PRINT USING formats and repeats string fields',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "!";"ABC";"DEF":END'),'AD\n');
 assert.equal(runApplicationBasic('10 PRINT USING "& Pole ";"North";"South":END'),'North Pole South Pole \n');
});

test('LPRINT USING routes string fields to the virtual printer',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "!";"ABC";"DEF":END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'AD\r\n');
});

test('PRINT# USING routes string fields to the chosen file',()=>{
 const files=createBrowserFiles();
 runApplicationBasic('10 OPEN "F.TXT" FOR OUTPUT AS #1\n20 PRINT #1,USING "!";"ABC";"DEF"\n30 CLOSE #1:END',files);
 assert.equal(files.readFile('F.TXT'),'AD\r\n');
});

test('unsupported USING numeric modifiers fail explicitly',()=>{
 assert.throws(()=>runApplicationBasic('10 PRINT USING "$###";12:END'),/не реализован/);
});
