// Synthetic missing and present line-target controls; no assets or audio.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const [name,source] of [['missing','10 IF 1 THEN 7\n20 END'],['present','10 IF 1 THEN 70\n20 END\n70 END']]){
 const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});try{m.initialize();m.loadText(source);m.run({maxStatements:100});console.log(JSON.stringify({name,errors,output:m.getOutput()}));}catch(e){console.log(JSON.stringify({name,exception:e.message,errors}));}
}
