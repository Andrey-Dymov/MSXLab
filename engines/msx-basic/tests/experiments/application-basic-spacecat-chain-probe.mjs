// Synthetic RUN chain and disk data; no original program, user media, or audio.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const initial of [1,32]) {
 const paths=[],errors=[],child='10 L=VPEEK(0)\n20 BLOAD "level_"+CHR$(64+L)+".scr",S\n30 END';
 const image=String.fromCharCode(0xfe,0,0x20,0,0x20,0,0,42);
 const m=createMachine({dialect:'msx',readFile(name){paths.push(String(name));const key=String(name).toUpperCase();return key==='CHILD.BAS'?child:key==='LEVEL_A.SCR'?image:null;},reportError(e){errors.push({code:e.code,line:e.line,kind:e.kind});}});
 for(const token of [0xcc,0xe9,0xea])m.services.MSX_STATEMENTS[token]=()=>{throw Error('audio blocked');};
 try{m.initialize();m.loadText(`10 VPOKE 0,${initial}:RUN "child.bas"`);m.run({maxStatements:1000});console.log(JSON.stringify({initial,paths,errors,result:m.services.msxReadVideo('vpeek',0x2000)}));}
 catch(e){console.log(JSON.stringify({initial,paths,errors,exception:e.message}));}
}
