import test from 'node:test';
import assert from 'node:assert/strict';
import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
import {createBrowserFiles} from '../../src/experiments/application-basic/browser-files.mjs';
import {createVirtualPrinter} from '../../src/experiments/application-basic/virtual-printer.mjs';
import {parseUsingFormat} from '../../src/experiments/application-basic/port6502/msx-using-format.mjs';

test('literal-only PRINT USING prints literal before error 5',()=>{
 for(const literal of ['ABC','A B','A:B','A%','A_B'])
  assert.equal(runApplicationBasic(`10 ON ERROR GOTO 100\n20 PRINT USING "${literal}";1\n30 END\n100 PRINT ERR;ERL:END`),`${literal} 5  20 \n`);
});

test('PRINT USING treats underscore before a numeric field as literal',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "_#";1:END'),'_1\n');
});

test('PRINT USING reports illegal function call for over 24 digit positions',()=>{
 assert.ok(parseUsingFormat('#'.repeat(24)));
 const source='10 ON ERROR GOTO 100\n20 PRINT USING "#########################";1\n30 END\n100 PRINT ERR;ERL:END';
 assert.equal(runApplicationBasic(source),' 5  20 \n');
});

test('PRINT USING accepts up to 24 fractional digit positions',()=>{
 const field='.'+'#'.repeat(24);
 const source=`10 PRINT USING "${field}";.5:END`;
 assert.equal(runApplicationBasic(source),'.5'+'0'.repeat(23)+'\n');
});

test('PRINT USING accepts a decimal point after the last digit position',()=>{
 const source='10 PRINT USING "##.";12;1;99.6:END';
 assert.equal(runApplicationBasic(source),'12. 1.%100.\n');
});

test('PRINT USING supports integer and decimal fields with padding and overflow',()=>{
 const source='10 PRINT USING "###.##";1.25;-1.25\n20 PRINT USING "##";123:END';
 assert.equal(runApplicationBasic(source),'  1.25 -1.25\n%123\n');
});

test('PRINT USING accepts comma-separated values',()=>{
 const source='10 PRINT USING "##.##";10.2,2,3.456,.24:END';
 assert.equal(runApplicationBasic(source),'10.20 2.00 3.46 0.24\n');
});

test('LPRINT USING accepts comma-separated values',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "##";1,2:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,' 1 2\r\n');
});

test('PRINT# USING accepts comma-separated values',()=>{
 const files=createBrowserFiles();
 runApplicationBasic('10 OPEN "F.TXT" FOR OUTPUT AS #1\n20 PRINT #1,USING "##";1,2\n30 CLOSE #1:END',files);
 assert.equal(files.readFile('F.TXT'),' 1 2\r\n');
});

test('PRINT USING supports mixed string and numeric fields',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "&:##";"A";3:END'),'A: 3\n');
});

test('LPRINT USING routes numeric fields to the virtual printer',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "##.##";25.3:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'25.30\r\n');
});

test('PRINT# USING routes numeric fields to the selected file',()=>{
 const files=createBrowserFiles();
 runApplicationBasic('10 OPEN "F.TXT" FOR OUTPUT AS #1\n20 PRINT #1,USING "##.##";25.3\n30 CLOSE #1:END',files);
 assert.equal(files.readFile('F.TXT'),'25.30\r\n');
});

test('PRINT USING supports leading and trailing numeric signs',()=>{
 const source='10 PRINT USING "+####";123;-123\n20 PRINT USING "####+";123;-123\n30 PRINT USING "###-";123;-123:END';
 assert.equal(runApplicationBasic(source),' +123 -123\n 123+ 123-\n123 123-\n');
});

test('LPRINT USING preserves explicit signs when a numeric field overflows',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "+##";123:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'%+123\r\n');
});

test('PRINT USING fills unused positions with asterisks',()=>{
 const source='10 PRINT USING "**######";123;-234:END';
 assert.equal(runApplicationBasic(source),'*****123****-234\n');
});

test('LPRINT USING routes asterisk-filled numbers to the printer',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "**######";-234:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'****-234\r\n');
});

test('PRINT USING groups digits using a comma in the numeric format',()=>{
 const source='10 PRINT USING "#,######.##";12345.67\n20 PRINT USING "#,###";123456:END';
 assert.equal(runApplicationBasic(source),'  12,345.67\n%123,456\n');
});

test('LPRINT USING routes grouped numeric output to the printer',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "#,###";1234;-12:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'1,234  -12\r\n');
});

test('PRINT USING supports scientific notation with four carets',()=>{
 const source='10 PRINT USING "##.##^^^^";234.56;-234.56;0:END';
 assert.equal(runApplicationBasic(source),' 2.35E+02-2.35E+02 0.00E+00\n');
});

test('PRINT USING accepts a decimal point before the exponent without fractional positions',()=>{
 const source='10 PRINT USING "###.^^^^";23.4;-23.4:END';
 assert.equal(runApplicationBasic(source),' 23.E+00-23.E+00\n');
});

test('LPRINT USING routes scientific notation to the printer',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "##.##^^^^";.0123:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,' 1.23E-02\r\n');
});

test('PRINT USING combines exponent and asterisk fill',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "**##.##^^^^";12.34;-12.34:END'),'*123.40E-01-123.40E-01\n');
});

test('PRINT USING accepts a grouping comma immediately before the decimal point',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "####,.##";1234.5:END'),'1,234.50\n');
});

test('LPRINT USING accepts grouping immediately before decimals',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "####,.##";1234.5:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'1,234.50\r\n');
});

test('PRINT USING ignores grouping inside an exponential field',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "#,###.##^^^^";1234.5:END'),'  123.45E+01\n');
});

test('LPRINT USING accepts grouping immediately before an exponential decimal field',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "####,.##^^^^";1234.5:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'  123.45E+01\r\n');
});


test('PRINT USING allows leading or trailing signs in exponential fields',()=>{
 const source='10 PRINT USING "+#.##^^^^";12.34;-12.34\n20 PRINT USING "#.##^^^^-";-12.34:END';
 assert.equal(runApplicationBasic(source),'+1.23E+01-1.23E+01\n1.23E+01-\n');
});

test('LPRINT USING routes signed exponential fields to the printer',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "+#.##^^^^";12.34:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'+1.23E+01\r\n');
});

test('PRINT USING supports dollar currency fields',()=>{
 const source='10 PRINT USING "$$###.##";12.35;-12.35:END';
 assert.equal(runApplicationBasic(source),'  $12.35 -$12.35\n');
});

test('PRINT USING supports asterisk-filled dollar fields',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "**$###.##";12.34:END'),'***$12.34\n');
});

test('LPRINT USING routes trailing-sign currency fields',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "$$###.##-";-12.35:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'  $12.35-\r\n');
});

test('PRINT USING combines currency with exponent',()=>{
 assert.equal(runApplicationBasic('10 PRINT USING "$$##.##^^^^";12.34;-12.34:END'),'$123.40E-01%-$123.40E-01\n');
});


test('PRINT USING places significant digits according to exponential field width',()=>{
 const source='10 PRINT USING "###.##^^^^";234.56;-234.56\n20 PRINT USING "#.##^^^^";234.56:END';
 assert.equal(runApplicationBasic(source),' 23.46E+01-23.46E+01\n .23E+03\n');
});

test('LPRINT USING allows an explicit sign with a wider exponential mantissa',()=>{
 const printer=createVirtualPrinter();
 runApplicationBasic('10 LPRINT USING "+###.##^^^^";234.56:END',{writePrinter:printer.write});
 assert.equal(printer.download().content,'+234.56E+00\r\n');
});
