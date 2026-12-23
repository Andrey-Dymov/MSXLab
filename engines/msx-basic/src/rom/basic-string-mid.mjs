// BASIC $689A–$68BA: MID$ positioning and length selection.
export function stepBasicStringMid(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x689a:[s.de,s.hl]=[s.hl,s.de];s.a=read(s.hl);call(0x68e6,0x689f);break;
    case 0x689f:{let b=s.bc>>>8,n=(b+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((b&15)===15?0x10:0)|(b===0x7f?4:0);b=dec(n);s.bc=(b<<8)|(s.bc&255);if(!b){s.pc=0x475a;break;}push(s.bc);call(0x69e4,0x68a8);break;}
    case 0x68a8:{const af=pop();s.a=af>>>8;s.f=af&255;const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;s.bc=0x6869;push(s.bc);s.a=dec(s.a);[,s.f]=sub(s.a,read(s.hl),true);s.bc&=255;if(!(s.f&1)){s.pc=pop();break;}s.bc=(s.bc&0xff00)|s.a;s.a=read(s.hl);[s.a,s.f]=sub(s.a,s.bc&255);[,s.f]=sub(s.a,s.de&255,true);s.bc=(s.a<<8)|(s.bc&255);if(!(s.f&1))s.bc=((s.de&255)<<8)|(s.bc&255);s.pc=pop();break;}
    default:throw new RangeError('Unsupported BASIC MID$ entry');
  }
  return s;
}
