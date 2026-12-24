// Synthetic startup state and filename computation; no real media or audio.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const initial of [0,1]) {
 const paths=[],errors=[];
 const m=createMachine({dialect:'msx',readFile(name){paths.push(String(name));return null;},reportError(e){errors.push(e);}});
 try{m.initialize();m.loadText(`10 VPOKE 0,${initial}\n20 L=VPEEK(0)\n30 BLOAD "level_"+CHR$(64+L)+".scr",S\n40 END`);m.run({maxStatements:1000});console.log(JSON.stringify({initial,paths,errors}));}catch(e){console.log(JSON.stringify({initial,paths,errors,exception:e.message}));}
}
