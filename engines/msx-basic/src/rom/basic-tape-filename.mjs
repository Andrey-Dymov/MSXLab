// BASIC $708C–$70B7: prepare the six-character cassette filename.
export function stepBasicTapeFilename(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  switch(s.pc){
    case 0x708c:s.hl=(s.hl-1)&65535;call(0x0010,0x708e);break;
    case 0x708e:if(!(s.f&0x40))s.pc=0x7098;else{push(s.hl);s.hl=0xf866;s.bc=0x0600|(s.bc&255);s.pc=0x70b1;}break;
    case 0x7098:call(0x4c64,0x709b);break;
    case 0x709b:push(s.hl);call(0x680f,0x709f);break;
    case 0x709f:s.hl=(s.hl-2)&65535;s.bc=(read(s.hl)<<8)|6;s.hl=0xf866;s.pc=0x70a7;break;
    case 0x70a7:for(let i=0;i<256;i++){s.a=read(s.de);write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;s.bc=(s.bc&0xff00)|dec(s.bc&255);if(s.f&0x40){s.pc=0x70b6;return s;}s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=0x70b0;return s;}}throw Error('Cassette filename copy exceeded 256 bytes');
    case 0x70b0:s.bc=((s.bc&255)<<8)|(s.bc&255);s.pc=0x70b1;break;
    case 0x70b1:for(let i=0;i<256;i++){write(s.hl,0x20);s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=0x70b6;return s;}}throw Error('Cassette filename padding exceeded 256 bytes');
    case 0x70b6:s.hl=pop();s.pc=pop();break;
    default:throw new RangeError('Unsupported BASIC tape filename entry');
  }
  return s;
}
