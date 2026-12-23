// BASIC $65C8–$65F4: compare two strings after temporary-descriptor cleanup.
export function stepBasicStringCompare(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),word=p=>read(p)|(read(p+1)<<8),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const call=(p,ret)=>{push(ret);s.pc=p;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const sub=(a,b,cp=false)=>{const d=a-b,v=d&255;return[v,(v&0x80)|((cp?b:v)&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const dec=a=>{const v=(a-1)&255;s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((a&15)===0?0x10:0)|(a===0x80?4:0)|2;return v;};
  switch(s.pc){
    case 0x65c8:call(0x67d0,0x65cb);break;
    case 0x65cb:s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.de=pop();push(s.bc);push((s.a<<8)|s.f);call(0x67d7,0x65d6);break;
    case 0x65d6:{const af=pop();s.a=af>>>8;s.f=af&255;s.de=(s.a<<8)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);s.hl=pop();s.pc=0x65de;break;}
    case 0x65de:for(let i=0;i<256;i++){s.a=(s.de&255)|(s.de>>>8);s.f=logic(s.a);if(!s.a){s.pc=pop();return s;}[s.a,s.f]=sub(s.de>>>8,1);if(s.f&1){s.pc=pop();return s;}s.a=0;s.f=0x44;[,s.f]=sub(s.a,s.de&255,true);{const carry=s.f&1;s.a=1;s.f=carry;}if(!(s.f&1)){s.pc=pop();return s;}s.de=(dec(s.de>>>8)<<8)|(s.de&255);s.de=(s.de&0xff00)|dec(s.de&255);s.a=read(s.bc);s.bc=(s.bc+1)&65535;[,s.f]=sub(s.a,read(s.hl),true);s.hl=(s.hl+1)&65535;if(!(s.f&0x40)){const carry=s.f&1;s.f=(s.f&0xc4)|(s.a&0x28)|(carry?0x10:1);s.pc=0x2e79;return s;}}throw Error('String comparison exceeded 255 bytes');
    default:throw new RangeError('Unsupported BASIC string comparison entry');
  }
  return s;
}
