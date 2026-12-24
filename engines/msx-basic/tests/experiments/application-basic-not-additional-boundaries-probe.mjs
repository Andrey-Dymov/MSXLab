import {runApplicationBasic} from '../../src/experiments/application-basic/runtime.mjs';
for(const [name,expr] of [['NEGFRAC','NOT -32768.9'],['POSFRAC','NOT 32768.9'],['NEGOUT','NOT -32769'],['POSOUT','NOT 32769'],['STRING_PAREN','NOT ("A")'],['NUMERIC_STRING','NOT ("1")'],['PAREN','NOT (1.9)'],['EFFECT','NOT A(0)+"A"']]) {
 const source=`10 ON ERROR GOTO 100\n20 R=${expr}\n30 PRINT "OK";R:END\n100 PRINT "ERROR";ERR;ERL:RESUME 150\n150 ON ERROR GOTO 200:DIM A(10):PRINT "DIM OK":END\n200 PRINT "DIM ERROR";ERR:END`;
 console.log(JSON.stringify({name,output:runApplicationBasic(source)}));
}
