// Synthetic CSNG observation; no external input or audio.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
const m=createMachine({dialect:'msx'});m.initialize();m.loadText(`10 ON ERROR GOTO 200
20 POKE &HC101,-(CSNG(0)=0)
30 POKE &HC102,-(CSNG(7/6)>1)
40 POKE &HC103,-(CSNG(-7/6)<-1)
50 POKE &HC104,-(CSNG(1.23456789#)=1.23457)
60 POKE &HC105,-(CSNG(1.23456789#)=1.23456789#)
70 A=CSNG("X"):POKE &HC106,1
80 POKE &HC1F0,1:END
200 POKE &HC110,ERR:RESUME NEXT`);m.run({maxStatements:1000});console.log(JSON.stringify({marker:m.state.MEM[0xc1f0],result:[...m.state.MEM.slice(0xc101,0xc107)],error:m.state.MEM[0xc110],output:m.getOutput()}));
