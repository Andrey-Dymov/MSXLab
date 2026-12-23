import { relinkBasicProgramLines } from './basic-program-line-relink.mjs';
// $4237–$4252: invoke edit hooks, relink lines and preserve the I/O channel.
// H_FINI/H_FINE and interpreter initialization $629A are explicit boundaries.
export function finalizeBasicProgramLine(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  if(s.pc===0x4237){push(0x423a);s.pc=0xff16;return s;}
  if(s.pc===0x423a){s.de=pop();push(0x423e);s.pc=0x4257;Object.assign(s,relinkBasicProgramLines(memory,s,options));if(s.pc!==0x423e)return s;
    s.hl=word(0xf864);setWord(0xf6bc,s.hl);push(0x4247);s.pc=0x629a;return s;}
  if(s.pc===0x4247){push(0x424a);s.pc=0xff1b;return s;}
  if(s.pc===0x424a){s.hl=word(0xf6bc);setWord(0xf864,s.hl);s.pc=0x4134;return s;}
  throw new RangeError('Unsupported program-line finalization entry');
}
