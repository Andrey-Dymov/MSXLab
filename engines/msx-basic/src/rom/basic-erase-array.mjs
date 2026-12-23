// BASIC $6477–$64A3: ERASE arrays and move remaining variable data.
export function stepBasicEraseArray(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  switch(s.pc){
    case 0x6477:s.a=1;write(0xf6a5,s.a);call(0x5ea4,0x647f);break;
    case 0x647f:{push(s.hl);write(0xf6a5,s.a);s.hl=s.bc;s.bc=(s.bc-5)&65535;const before=s.hl,sum=before+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf6c6);s.pc=0x648f;break;}
    case 0x648f:call(0x0020,0x6490);break;
    case 0x6490:s.a=read(s.de);write(s.bc,s.a);s.de=(s.de+1)&65535;s.bc=(s.bc+1)&65535;if(!(s.f&0x40)){s.pc=0x648f;break;}s.bc=(s.bc-1)&65535;s.hl=s.bc;write(0xf6c6,s.hl);write(0xf6c7,s.hl>>>8);s.hl=pop();s.a=read(s.hl);{const a=s.a,b=0x2c,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);}if(!(s.f&0x40)){s.pc=pop();break;}call(0x0010,0x64a2);break;
    case 0x64a2:s.pc=0x6477;break;
    default:throw new RangeError('Unsupported BASIC ERASE entry');
  }
  return s;
}
