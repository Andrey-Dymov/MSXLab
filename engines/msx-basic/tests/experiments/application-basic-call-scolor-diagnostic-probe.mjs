// Isolated synthetic diagnostic; logs only token bytes and pointers.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const source of [
 '10 COLOR 15,1,4:SCREEN 2:OPEN "GRP:" AS #1::_SCOLOR(15,1):END',
 '10 COLOR 99,1,4:END',
 '10 _SCOLOR(15,1):END',
 '10 CALL SCOLOR(15,1):END'
]) {
 let machine;
 machine=createMachine({dialect:'msx', reportError(e){
  const s=machine.state,p=s.msxStatement?.ptr??0,t=s.B.TXTPTR;
  console.log(JSON.stringify({error:e.message,statementPtr:p,errorPtr:t,bytes:Array.from({length:40},(_,i)=>s.MEM[(p-8+i)&65535])}));
 }});
 machine.initialize();machine.loadText(source);machine.run({maxStatements:500});
}
