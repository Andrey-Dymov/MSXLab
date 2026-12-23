// BASIC $4356–$4365: select keyword list after H_CRUS returns.
// The keyword table is read from the machine ROM, not reconstructed.
export function selectBasicKeywordTable(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  s.hl=0x3a3e;let old=s.a,d=old-0x41,r=d&255;
  s.a=r;s.f=(r&0xa8)|(r===0?0x40:0)|((old^0x41^d)&0x10)|(((old^0x41)&(old^d)&0x80)?4:0)|2|(d<0?1:0);
  old=s.a;d=old+old;r=d&255;s.a=r;s.f=(r&0xa8)|(r===0?0x40:0)|((old^old^d)&0x10)|((~(old^old)&(old^d)&0x80)?4:0)|(d>255?1:0);
  s.bc=s.a;const sum=s.hl+s.bc;s.f=(s.f&0xc4)|(((sum&65535)>>>8)&0x28)|(((s.hl&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.hl=sum&65535;
  const low=read(s.hl);s.hl=(s.hl+1)&65535;s.de=low|(read(s.hl)<<8);
  s.hl=(pop()+1)&65535;push(s.hl);s.pc=0x4366;return s;
}
