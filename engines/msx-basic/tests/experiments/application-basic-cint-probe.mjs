import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const [name,source] of [
 ['CINT direct','10 PRINT CINT(1.2):END'],
 ['DEF FN with CINT','10 DEF FNN(X)=CINT(RND(X)*14)*8+40\n20 A=FNN(1):END'],
 ['DEF FN without CINT','10 DEF FNN(X)=INT(RND(X)*14)*8+40\n20 A=FNN(1):END'],
]) {
 const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});try{m.initialize();m.loadText(source);m.run({maxStatements:1000});console.log(JSON.stringify({name,errors,output:m.getOutput()}));}catch(e){console.log(JSON.stringify({name,exception:e.message,errors}));}
}
