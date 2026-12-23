// BASIC $696E–$69AA: parse MID$ assignment and prepare its string operands.
export function stepBasicMidAssignStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  switch(s.pc){
    case 0x696e:call(0x0008,0x696f);break;
    case 0x6970:call(0x5ea4,0x6973);break;
    case 0x6973:call(0x3058,0x6976);break;
    case 0x6976:push(s.hl);push(s.de);[s.de,s.hl]=[s.hl,s.de];s.hl=(s.hl+1)&65535;s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=read(0xf6c6)|(read(0xf6c7)<<8);call(0x0020,0x6981);break;
    case 0x6981:if(s.f&1)s.pc=0x6993;else{s.hl=read(0xf676)|(read(0xf677)<<8);call(0x0020,0x6987);}break;
    case 0x6987:if(!(s.f&1))s.pc=0x6993;else{s.hl=pop();push(s.hl);call(0x6611,0x698e);}break;
    case 0x698e:s.hl=pop();push(s.hl);call(0x2ef3,0x6993);break;
    case 0x6993:{s.hl=pop();const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;call(0x0008,0x6996);break;}
    case 0x6997:call(0x521c,0x699a);break;
    case 0x699a:s.f=logic(s.a);if(!s.a)s.pc=0x475a;else{push((s.a<<8)|s.f);s.a=read(s.hl);call(0x69e4,0x69a3);}break;
    case 0x69a3:push(s.de);call(0x4c5f,0x69a7);break;
    case 0x69a7:push(s.hl);call(0x67d0,0x69ab);break;
    default:throw new RangeError('Unsupported BASIC MID$ assignment entry');
  }
  return s;
}
