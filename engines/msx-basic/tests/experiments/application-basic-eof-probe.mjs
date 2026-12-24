// Differential fixture: synthetic data only, no user files or audio.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
const files=new Map([['EMPTY.TXT',''],['ONE.TXT','A'],['MARK.TXT','A\x1aB']]);
const m=createMachine({dialect:'msx',openChannel(name,mode){const data=files.get(name.toUpperCase());if(mode!=='rb'||data===undefined)return null;let p=0;return {read(){return p<data.length?data.charCodeAt(p++):-1;},close(){}};}});
m.initialize();m.loadText(`10 ON ERROR GOTO 300
20 OPEN "EMPTY.TXT" FOR INPUT AS #1:POKE &HC101,128+EOF(1):CLOSE #1
30 OPEN "ONE.TXT" FOR INPUT AS #1:POKE &HC102,128+EOF(1):POKE &HC103,128+EOF(1)
40 A$=INPUT$(1,#1):POKE &HC104,ASC(A$):POKE &HC105,128+EOF(1):CLOSE #1
50 OPEN "MARK.TXT" FOR INPUT AS #1:A$=INPUT$(1,#1):POKE &HC106,128+EOF(1):CLOSE #1
60 A=EOF(1):POKE &HC107,1
70 POKE &HC100,1:END
300 POKE &HC108,ERR:RESUME NEXT`);m.run({maxStatements:1000});console.log(JSON.stringify([...m.state.MEM.slice(0xc100,0xc109)]));
