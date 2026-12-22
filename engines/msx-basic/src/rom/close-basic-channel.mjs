import { getFileChannel } from './file-channel.mjs';
// BASIC $6B24–$6B5A: close channel up to external device calls.
// $6D7B wraps channel zero, returning through $6317 to reload TEMP.
export function closeBasicChannel(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x6d7b,0x6b24].includes(s.pc))throw new RangeError('Unsupported channel close entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const done=()=>{s.pc=pop();if(s.pc===0x6317){s.hl=word(0xf6a7);s.pc=pop();}return s;};
  if(s.pc===0x6d7b){s.bc=0x6317;push(s.bc);s.a=0;s.f=0x44;}
  push(s.hl);s.f=logical(s.a);
  if(s.a===0){s.a=read(0xf87c)&1;s.f=logical(s.a)|0x10;if(s.a!==0){s.hl=pop();return done();}}
  push(0x6b33);Object.assign(s,getFileChannel(memory,s));
  if(s.pc!==0x6b33)return s;
  if(!(s.f&0x40)){
    setWord(0xf864,s.hl);push(s.hl);
    if(!(s.f&1)){push(0x6b3e);s.pc=0xfe62;return s;}
    s.a=2;push(0x6b46);s.pc=0x6f8f;return s;
  }
  push(s.hl);s.de=7;const old=s.hl,sum=old+7;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+7>0xfff)?0x10:0)|(sum>65535?1:0);
  write(s.hl,s.a);s.hl=(s.a<<8)|s.a;setWord(0xf864,s.hl);s.hl=pop();
  const value=read(s.hl),a=s.a,r=a+value;s.a=r&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((a^value^r)&0x10)|((~(a^value)&(a^r)&0x80)?4:0)|(r>255?1:0);
  write(s.hl,0);s.hl=pop();return done();
}
