// Synthetic control flow reproducing missing entry/termination, without assets.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const [name,source] of [
 ['fallthrough-after-gosub','10 GOSUB 30\n20 A=1\n30 RETURN'],
 ['terminated-after-gosub','10 GOSUB 30\n20 END\n30 RETURN'],
 ['uninvoked-subroutine','10 DATA 1\n20 RETURN'],
 ['explicit-gosub','10 GOSUB 30\n20 END\n30 RETURN'],
]) {
 const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});
 try {m.initialize();m.loadText(source);m.run({maxStatements:1000});console.log(JSON.stringify({name,errors,output:m.getOutput()}));}
 catch(e) {console.log(JSON.stringify({name,exception:e.message,errors}));}
}
