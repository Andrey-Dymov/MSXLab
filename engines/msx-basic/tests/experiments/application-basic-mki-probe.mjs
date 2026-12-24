import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});try{m.initialize();m.loadText('10 A$=MKI$(4660):PRINT LEN(A$):END');m.run({maxStatements:1000});console.log(JSON.stringify({errors,output:m.getOutput()}));}catch(e){console.log(JSON.stringify({exception:e.message,errors}));}
