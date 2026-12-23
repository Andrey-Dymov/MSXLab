import { clearBasicTraps } from './basic-trap-clear.mjs';
// $629A–$62A9: invoke initialization hooks, set TEMP and clear traps.
export function startBasicInitialization(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x629a){push(0x629d);s.pc=0xfecb;return s;}
  if(s.pc===0x629d){s.hl=(word(0xf676)-1)&65535;s.pc=0x62a1;}
  if(s.pc===0x62a1){push(0x62a4);s.pc=0xfed0;return s;}
  if(s.pc===0x62a4){setWord(0xf6a7,s.hl);s.pc=0x62a7;}
  if(s.pc===0x62a7){push(0x62aa);s.pc=0x636e;return clearBasicTraps(memory,s);}
  throw new RangeError('Unsupported BASIC initialization entry');
}
