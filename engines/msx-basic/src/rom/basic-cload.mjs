// BASIC $703F–$708B: CLOAD/verify setup and program verification outcome.
export function stepBasicCload(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  switch(s.pc){
    case 0x703f:[s.a,s.f]=sub(s.a,0x91);if(s.f&0x40)s.pc=0x7045;else{s.a=0;s.f=0x44;s.bc=0x232f;s.pc=0x7047;}break;
    case 0x7045:s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;s.hl=(s.hl+1)&65535;s.pc=0x7047;break;
    case 0x7047:[,s.f]=sub(s.a,1,true);push((s.a<<8)|s.f);call(0x708c,0x704d);break;
    case 0x704d:s.bc=(s.bc&0xff00)|0xd3;call(0x70b8,0x7052);break;
    case 0x7052:{const af=pop();s.a=af>>>8;s.f=af&255;write(0xf7f8,s.a);if(s.f&1)call(0x6287,0x7059);else s.pc=0x7059;break;}
    case 0x7059:s.a=read(0xf7f8);[,s.f]=sub(s.a,1,true);write(0xf3f5,s.a);push((s.a<<8)|s.f);call(0x54ea,0x7065);break;
    case 0x7065:{const af=pop();s.a=af>>>8;s.f=af&255;s.hl=read(0xf676)|(read(0xf677)<<8);call(0x715d,0x706c);break;}
    case 0x706c:if(!(s.f&0x40))s.pc=0x707e;else{write(0xf6c2,s.hl);write(0xf6c3,s.hl>>>8);s.pc=0x7071;}break;
    case 0x7071:s.hl=0x3fd7;call(0x6678,0x7077);break;
    case 0x7077:s.hl=read(0xf676)|(read(0xf677)<<8);push(s.hl);s.pc=0x4237;break;
    case 0x707e:s.hl=(s.hl+1)&65535;[s.de,s.hl]=[s.hl,s.de];s.hl=read(0xf6c2)|(read(0xf6c3)<<8);call(0x0020,0x7084);break;
    case 0x7084:if(s.f&1)s.pc=0x7071;else{s.de=(s.de&0xff00)|0x14;s.pc=0x406f;}break;
    default:throw new RangeError('Unsupported BASIC CLOAD entry');
  }
  return s;
}
