// PAL MSX1 BIOS IRQ music dispatch $0C73–$0C8F. The IRQ handler reaches
// $0C73 after its interval handling; $113B and keyboard scanning are external.
export function stepBiosPlayDispatch(memory, registers) {
  const s = {...registers};
  for (const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if (!Number.isInteger(s[name]) || s[name]<0 || s[name]>max) throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535), write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const parity=v=>{let p=v;p^=p>>>4;p^=p>>>2;p^=p>>>1;return !(p&1);};
  const cp=(a,b)=>{const d=a-b,v=d&255;return(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc) {
    case 0x0c73:
      write(0xfca2,s.hl);write(0xfca3,s.hl>>>8);
      s.hl=(read(0xfc9e)|(read(0xfc9f)<<8))+1&65535;
      write(0xfc9e,s.hl);write(0xfc9f,s.hl>>>8);
      s.a=read(0xfb3f);s.bc=(s.bc&0xff00)|s.a;s.a=0;s.f=0x44;s.pc=0x0c82;
      break;
    case 0x0c82: {
      const old=s.bc&255, value=(old>>>1)|((s.f&1)<<7);
      s.bc=(s.bc&0xff00)|value;
      s.f=(value&0xa8)|(value===0?0x40:0)|(parity(value)?4:0)|(old&1);
      push((s.a<<8)|s.f);push(s.bc);
      if(s.f&1){push(0x0c89);s.pc=0x113b;}else s.pc=0x0c89;
      break;
    }
    case 0x0c89: {
      s.bc=pop();const af=pop();s.a=af>>>8;s.f=af&255;
      const old=s.a;s.a=(old+1)&255;
      s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);
      s.f=cp(s.a,3);s.pc=(s.f&1)?0x0c82:0x0c90;
      break;
    }
    default: throw new RangeError('Unsupported BIOS music dispatch entry');
  }
  return s;
}
