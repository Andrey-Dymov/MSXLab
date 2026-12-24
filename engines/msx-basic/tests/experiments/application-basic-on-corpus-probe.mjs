// Minimal, silent ON-event probes from the corpus. No audio or external files.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
for(const [name,source] of [
 ['STOP ON', '10 STOP ON:END'],
 ['ON STOP GOSUB', '10 ON STOP GOSUB 100:END\n100 RETURN'],
 ['ON INTERVAL GOSUB', '10 ON INTERVAL=1 GOSUB 100:END\n100 RETURN'],
 ['INTERVAL ON', '10 INTERVAL ON:END'],
 ['ON GOTO standard', '10 A=1:ON A GOTO 30,40\n20 END\n30 PRINT 1:END\n40 PRINT 2:END'],
]) {
 let result=null,stage='load';const m=createMachine({dialect:'msx',reportError(info){result??={stage,code:info.code,line:info.line};},writeChar(){}});
 m.services.MSX_STATEMENTS[0xe9]=()=>{throw Error('sound');};m.services.MSX_STATEMENTS[0xea]=()=>{throw Error('music');};
 try{m.initialize();m.loadText(source);stage='run';if(!result)m.run({maxStatements:100});console.log(JSON.stringify({name,result:result??'finished'}));}
 catch(e){console.log(JSON.stringify({name,result:result??{stage,error:String(e.message)}}));}
}
