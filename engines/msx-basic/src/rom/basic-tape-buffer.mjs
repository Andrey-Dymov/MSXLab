// BASIC $7281–$72A5: cassette channel buffer position and byte storage.
export function stepBasicTapeBuffer(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const add=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const and=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0)|0x10;};
  switch(s.pc){
    case 0x7281:s.bc=6;add(s.bc);s.a=read(s.hl);s.bc=(s.bc&0xff00)|s.a;write(s.hl,0);s.pc=0x72a1;break;
    case 0x728b:s.de=(s.de&0xff00)|s.a;s.bc=6;add(s.bc);s.a=read(s.hl);write(s.hl,inc(s.a));s.hl=(s.hl+3)&65535;push(s.hl);s.bc=(s.bc&0xff00)|s.a;add(s.bc);write(s.hl,s.de&255);s.hl=pop();s.pc=pop();break;
    case 0x729b:s.bc=6;add(s.bc);s.a=read(s.hl);write(s.hl,inc(s.a));s.pc=0x72a1;break;
    case 0x72a1:s.hl=(s.hl+3)&65535;s.f=and(s.a);s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC tape buffer entry');
  }
  return s;
}
