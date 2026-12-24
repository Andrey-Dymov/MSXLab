import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const source of ['10 SCREEN 2:CIRCLE (32,32),8,15:END','10 SCREEN 2:CIRCLE STEP(1,1),8,15:END']) {
 const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});try{m.initialize();m.loadText(source);m.run({maxStatements:1000});console.log(JSON.stringify({source,errors,output:m.getOutput()}));}catch(e){console.log(JSON.stringify({source,exception:e.message,errors}));}
}
