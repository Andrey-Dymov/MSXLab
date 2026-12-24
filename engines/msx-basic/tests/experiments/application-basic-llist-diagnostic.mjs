import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';

const printed=[];let error;
const m=createMachine({dialect:'msx',writePrinter(value){printed.push(value);},reportError(info){error=info;}});
m.initialize();m.clearOutput();m.loadText('10 PRINT "A"\n20 PRINT "B"\n30 PRINT "C"');m.processLine('LLIST 20-30');
console.log(JSON.stringify({error,printed,output:m.getOutput()}));
