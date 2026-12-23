// PAL MSX1 BIOS music GETQ wrapper $11E2–$11ED and internal queue read
// $14AD–$14D9. Queue descriptor pointer and buffers remain caller-owned.
export function readBiosPlayQueue(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x11e2,0x14ad].includes(s.pc))throw new RangeError('Expected BIOS music GETQ entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const inc=a=>{const v=(a+1)&255;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);return v;};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const cp=(a,b)=>{const d=a-b,v=d&255;return(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const rlca=()=>{const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);};
  const addhl=v=>{const a=s.hl,d=a+v;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  const wrapper=s.pc===0x11e2;if(wrapper){s.a=read(0xfb3e);push(s.hl);push(s.de);push(s.bc);push(0x11eb);}
  // CALL $14FA; CALL $1504; resolve queue descriptor.
  push(0x14b0);push(0x14fd);rlca();s.bc=(s.a<<8)|(s.bc&255);rlca();[s.a,s.f]=add(s.a,s.bc>>>8);
  s.bc=s.a;s.hl=word(0xf3f3);addhl(s.bc);if(pop()!==0x14fd)throw new Error('Queue lookup return changed');
  s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.f=logic(s.a);if(pop()!==0x14b0)throw new Error('Queue descriptor return changed');
  write(s.hl,0);
  if(s.a){s.bc=s.a;s.hl=0xf970;addhl(s.bc);s.a=read(s.hl);}
  else {
    s.a=s.bc&255;s.f=cp(s.a,s.bc>>>8);
    if(!(s.f&0x40)){
      s.hl=(s.hl+1)&65535;s.a=inc(s.a);s.a&=read(s.hl);s.f=logic(s.a)|0x10;
      s.hl=(s.hl-2)&65535;push(s.hl);s.hl=(s.hl+3)&65535;s.bc=(s.bc&0xff00)|s.a;
      s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;s.bc&=0xff;addhl(s.bc);s.a=read(s.hl);s.hl=pop();write(s.hl,s.bc&255);s.f=logic(s.a);
      if(!s.a){s.a=inc(s.a);s.a=0;}
    }
  }
  s.pc=pop();if(wrapper){if(s.pc!==0x11eb)throw new Error('Music GETQ return changed');s.bc=pop();s.de=pop();s.hl=pop();s.pc=pop();}return s;
}
