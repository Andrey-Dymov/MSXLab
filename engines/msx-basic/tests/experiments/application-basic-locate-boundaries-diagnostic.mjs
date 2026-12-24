import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
const cases=[['S0_LAST',0,39,23],['S0_X40',0,40,0],['S0_XNEG',0,-1,0],['S0_Y24',0,0,24],['S1_LAST',1,31,23],['S1_X32',1,32,0],['S1_XNEG',1,-1,0],['S1_Y24',1,0,24]];
for(const [name,mode,x,y] of cases){
 const lines=[`10 SCREEN ${mode}${mode===0?':WIDTH 40':''}:ON ERROR GOTO 100`,`20 LOCATE ${x},${y}`, '30 POKE &HC1F1,POS(0):POKE &HC1F2,CSRLIN:POKE &HC1F0,1:END','100 POKE &HC1F3,ERR:POKE &HC1F4,ERL:POKE &HC1F0,2:END'];
 const m=createMachine({dialect:'msx'});m.initialize();m.loadText(lines.join('\n'));m.run({maxStatements:500});
 console.log(JSON.stringify({name,actual:Array.from({length:5},(_,i)=>m.state.MEM[0xc1f0+i])}));
}
