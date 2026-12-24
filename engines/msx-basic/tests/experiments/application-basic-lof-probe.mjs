// Differential fixture: synthetic data only, no user files or audio.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
const files=new Map([['EMPTY.TXT',''],['ONE.TXT','A'],['MARK.TXT','A\x1aB']]);
const m=createMachine({dialect:'msx',openChannel(name,mode){const data=files.get(name.toUpperCase());if(mode!=='rb'||data===undefined)return null;let p=0;return {read(){return p<data.length?data.charCodeAt(p++):-1;},close(){}};}});
m.initialize();m.loadText(`10 OPEN "MARK.TXT" FOR INPUT AS #1
20 A=LOF(1):PRINT A:END`);m.run({maxStatements:1000});console.log(JSON.stringify({output:m.getOutput(),error:m.state.ERR}));
