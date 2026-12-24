// Synthetic preprocessing directives; no user source, media, or sound.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const [name,source] of [
 ['plain-basic','10 A=1\n20 END'],
 ['file-directive','FILE "asset.bin"\n10 A=1\n20 END'],
 ['include-directive','INCLUDE "extra.inc"\n10 A=1\n20 END'],
]) {
 const errors=[],m=createMachine({dialect:'msx',reportError:e=>errors.push(e)});
 try {m.initialize();m.loadText(source);m.run({maxStatements:100});console.log(JSON.stringify({name,errors,output:m.getOutput()}));}
 catch(e) {console.log(JSON.stringify({name,exception:e.message,errors}));}
}
