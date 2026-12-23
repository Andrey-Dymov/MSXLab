// PAL MSX1 BIOS LFTQ $00F6 and PUTQ $00F9, bodies $1492–$14AC,
// $14EB–$150F. The queue pointer at $F3F3 and queue memory are caller-owned.
export function stepBiosPlayQueue(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x00f6,0x00f9].includes(s.pc))throw new RangeError('Expected LFTQ or PUTQ');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const inc=a=>{const v=(a+1)&255;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((a&15)===15?0x10:0)|(a===0x7f?4:0);return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const rlca=()=>{const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);};
  const addhl=v=>{const a=s.hl,d=a+v;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  // CALL $14FA; CALL $1504; calculate 6 * queue index and table entry.
  const put=s.pc===0x00f9;push(put?0x1495:0x14ee);push(0x14fd);
  rlca();s.bc=(s.a<<8)|(s.bc&255);rlca();[s.a,s.f]=add(s.a,s.bc>>>8);
  s.bc=s.a;s.hl=word(0xf3f3);addhl(s.bc);s.pc=pop();if(s.pc!==0x14fd)throw new Error('Queue lookup return changed');
  s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.f=logic(s.a);s.pc=pop();
  if(s.pc!==(put?0x1495:0x14ee))throw new Error('Queue descriptor return changed');
  s.a=inc(s.bc>>>8);s.hl=(s.hl+1)&65535;s.a&=read(s.hl);s.f=logic(s.a)|0x10;
  if(!put){s.bc=(s.a<<8)|(s.bc&255);s.a=s.bc&255;[s.a,s.f]=sub(s.a,s.bc>>>8);s.a&=read(s.hl);s.f=logic(s.a)|0x10;s.hl=s.a;s.pc=pop();return s;}
  {const b=s.bc&255,d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);}
  if(s.f&0x40){s.pc=pop();return s;}
  push(s.hl);s.hl=(s.hl-3)&65535;{const v=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;}
  s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|s.a;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;s.bc&=0xff;addhl(s.bc);write(s.hl,s.de&255);s.hl=pop();write(s.hl,s.bc&255);s.pc=pop();return s;
}
