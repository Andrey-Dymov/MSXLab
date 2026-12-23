// $6267–$6274: verify the stack leaves 120 bytes beyond the requested area.
// On failure the original continues at $6275 to rebuild links and report OOM.
export function checkBasicMemorySpace(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x6267,0x6268].includes(s.pc))throw new RangeError('Unsupported memory check entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x6267)push(s.hl);[s.a,s.f]=sub(0x88,s.hl&255);s.hl=(s.hl&0xff00)|s.a;[s.a,s.f]=sub(0xff,s.hl>>>8,s.f&1);s.hl=(s.a<<8)|(s.hl&255);
  if(s.f&1){s.pc=0x6275;return s;}
  const old=s.hl,sum=old+s.sp;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.sp&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.hl=pop();
  if(s.f&1){s.pc=pop();return s;}s.pc=0x6275;return s;
}
