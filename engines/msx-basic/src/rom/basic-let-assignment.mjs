// BASIC $4880–$48AF and $48DE–$48E3: LET lookup, expression and numeric
// assignment. $4884 is an inline syntax parameter; string handling is separate.
export function stepBasicLetAssignment(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x4880){push(0x4883);s.pc=0x5ea4;return s;}
  if(s.pc===0x4883){push(0x4884);s.pc=0x0008;return s;}
  if(s.pc===0x4885){write(0xf6a7,s.de);write(0xf6a8,s.de>>>8);push(s.de);s.a=read(0xf663);push((s.a<<8)|s.f);push(0x4891);s.pc=0x4c64;return s;}
  if(s.pc===0x4891){const af=pop();s.a=af>>>8;s.f=af&255;s.pc=0x4892;}
  if(s.pc===0x4892){const w=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=w;s.pc=0x4893;}
  if(s.pc===0x4893){s.bc=(s.a<<8)|(s.bc&255);s.a=read(0xf663);s.f=cp(s.a,s.bc>>>8);s.a=s.bc>>>8;if(!(s.f&0x40)){push(0x489e);s.pc=0x517a;return s;}s.pc=0x48a1;}
  if(s.pc===0x489e){s.a=read(0xf663);s.pc=0x48a1;}
  if(s.pc===0x48a1){s.de=0xf7f6;s.f=cp(s.a,2);if(s.a===2)s.de=0xf7f8;s.pc=0x48ab;}
  if(s.pc===0x48ab){push(s.hl);s.f=cp(s.a,3);s.pc=s.a===3?0x48b0:0x48de;if(s.pc===0x48b0)return s;}
  if(s.pc===0x48de){push(0x48e1);s.pc=0x2ef3;return s;}
  if(s.pc===0x48e1){s.de=pop();s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported LET assignment entry');
}
