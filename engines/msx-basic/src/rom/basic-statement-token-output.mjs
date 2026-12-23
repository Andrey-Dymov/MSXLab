import { writeBasicTokenByte } from './basic-token-buffer-write.mjs';
// BASIC $43CC–$43DF: restore KBUF state, prefix ELSE, and handle CALL/_ token.
// Stops at $4406, $43E0 or the buffer error $406F.
export function outputBasicStatementToken(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const emit=ret=>{push(ret);Object.assign(s,writeBasicTokenByte(memory,s));return s.pc===ret;};
  if(s.pc===0x43cc){
    s.bc=pop();s.de=pop();s.f=cp(s.a,0xa1);push((s.a<<8)|s.f);
    if(s.f&0x40){s.a=0x3a;if(!emit(0x43d4))return s;}
    const af=pop();s.a=af>>>8;s.f=af&255;s.f=cp(s.a,0xca);
    if(!(s.f&0x40)){s.f=cp(s.a,0x5f);if(!(s.f&0x40)){s.pc=0x4406;return s;}}
    s.pc=0x43dd;
  }
  if(s.pc===0x43dd){if(!(s.f&1)&&!emit(0x43e0))return s;s.pc=0x43e0;return s;}
  throw new RangeError('Unsupported statement output entry');
}
