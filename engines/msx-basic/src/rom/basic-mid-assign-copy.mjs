// BASIC $69AB–$69E3: choose the affected span and copy MID$ assignment bytes.
export function stepBasicMidAssignCopy(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  if(s.pc===0x69ab){[s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.bc=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.bc=(s.a<<8)|(s.bc&255);let v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;push(s.hl);s.hl=0x3297;v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;s.a=s.bc&255;s.f=logic(s.a);if(!s.a){s.pc=pop();return s;}s.a=read(s.hl);[s.a,s.f]=sub(s.a,s.bc>>>8);if(s.f&1){s.pc=0x475a;return s;}s.a=inc(s.a);[,s.f]=sub(s.a,s.bc&255,true);if(!(s.f&1))s.a=s.bc&255;s.pc=0x69c3;}
  if(s.pc===0x69c3){s.bc=(s.bc&0xff00)|dec(s.bc>>>8);s.bc&=255;push(s.de);s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|(s.de&255);const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.bc=(s.a<<8)|(s.bc&255);s.de=pop();[s.de,s.hl]=[s.hl,s.de];s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|s.a;[s.de,s.hl]=[s.hl,s.de];s.a=s.bc&255;s.f=logic(s.a);if(!s.a){s.pc=pop();return s;}s.pc=0x69db;}
  if(s.pc===0x69db){for(let i=0;i<256;i++){s.a=read(s.de);write(s.hl,s.a);s.de=(s.de+1)&65535;s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|dec(s.bc&255);if(s.f&0x40){s.pc=pop();return s;}s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=pop();return s;}}throw Error('MID$ assignment copy exceeded 256 bytes');}
  throw new RangeError('Unsupported BASIC MID$ assignment copy entry');
}
