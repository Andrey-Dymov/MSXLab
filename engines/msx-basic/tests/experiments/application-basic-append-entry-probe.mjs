// Isolated in-memory synthetic channels. No user files or audio.
import {createMachine} from '../../src/experiments/application-basic/port6502/machine.mjs';
const files=new Map([['ONE.TXT','A']]),paths=[],errors=[];
const m=createMachine({dialect:'msx',reportError:e=>errors.push(e),openChannel(name,mode){
 const key=String(name).toUpperCase();paths.push({name:key,mode});let data=files.get(key);if(data===undefined&&mode!=='wb')return null;if(mode==='wb')data='';let pos=mode==='ab'?data.length:0;
 return {read(){return pos<data.length?data.charCodeAt(pos++):-1;},write(byte){data=data.slice(0,pos)+String.fromCharCode(byte&255)+data.slice(pos+1);pos++;files.set(key,data);return true;},close(){files.set(key,data);}};
}});
try {m.initialize();m.loadText(`10 ON ERROR GOTO 300
20 OPEN "NOFILE.TXT" FOR APPEND AS #1
30 OPEN "ONE.TXT" FOR APPEND AS #1
40 PRINT #1,"B";:CLOSE #1
50 OPEN "ONE.TXT" FOR INPUT AS #1
60 A$=INPUT$(2,#1):PRINT A$:CLOSE #1
70 END
300 PRINT ERR:RESUME NEXT`);m.run({maxStatements:1000});console.log(JSON.stringify({paths,errors,output:m.getOutput(),contents:files.get('ONE.TXT')}));}
catch(e){console.log(JSON.stringify({paths,errors,output:m.getOutput(),contents:files.get('ONE.TXT'),exception:e.message}));}
