// BASIC $643E–$6476: SWAP variable values with type and allocation checks.
export function stepBasicSwap(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255),writeWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const exchangeStack=()=>{const v=word(s.sp);writeWord(s.sp,s.hl);s.hl=v;};
  switch(s.pc){
    case 0x643e:call(0x5ea4,0x6441);break;
    case 0x6441:push(s.de);push(s.hl);s.hl=0xf7bc;call(0x2ef3,0x6449);break;
    case 0x6449:s.hl=word(0xf6c4);exchangeStack();call(0x0028,0x644e);break;
    case 0x644e:push((s.a<<8)|s.f);call(0x0008,0x6450);break;
    case 0x6451:call(0x5ea4,0x6454);break;
    case 0x6454:{const af=pop();s.a=af>>>8;s.f=af&255;s.bc=(s.a<<8)|(s.bc&255);call(0x0028,0x6457);break;}
    case 0x6457:{const a=s.a,b=s.bc>>>8,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);if(!(s.f&0x40)){s.pc=0x406d;break;}exchangeStack();[s.de,s.hl]=[s.hl,s.de];push(s.hl);s.hl=word(0xf6c4);call(0x0020,0x6462);break;}
    case 0x6462:if(!(s.f&0x40)){s.pc=0x6474;break;}s.de=pop();s.hl=pop();exchangeStack();push(s.de);call(0x2ef3,0x646b);break;
    case 0x646b:s.hl=pop();s.de=0xf7bc;call(0x2ef3,0x6472);break;
    case 0x6472:s.hl=pop();s.pc=pop();break;
    case 0x6474:s.pc=0x475a;break;
    default:throw new RangeError('Unsupported BASIC SWAP entry');
  }
  return s;
}
