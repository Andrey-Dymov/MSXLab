// BASIC $70B8–$70FE: find a cassette header matching file type and name.
export function stepBasicTapeSearch(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const call=(target,ret)=>{push(ret);s.pc=target;};
  const cp=b=>{const a=s.a,d=a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  switch(s.pc){
    case 0x70b8:call(0x72e9,0x70bb);break;
    case 0x70bb:s.bc=0x0a00|(s.bc&255);s.pc=0x70bd;break;
    case 0x70bd:call(0x72d4,0x70c0);break;
    case 0x70c0:cp(s.bc&255);if(!(s.f&0x40)){s.pc=0x70b8;break;}s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(s.bc>>>8)s.pc=0x70bd;else{s.hl=0xf871;push(s.hl);s.bc=0x0600|(s.bc&255);s.pc=0x70cb;}break;
    case 0x70cb:call(0x72d4,0x70ce);break;
    case 0x70ce:write(s.hl,s.a);s.hl=(s.hl+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(s.bc>>>8)s.pc=0x70cb;else{s.hl=pop();s.de=0xf866;s.bc=0x0600|(s.bc&255);s.pc=0x70d8;}break;
    case 0x70d8:for(let i=0;i<256;i++){s.a=read(s.de);s.de=(s.de+1)&65535;cp(0x20);if(!(s.f&0x40)){s.pc=0x70e2;return s;}s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=0x70ef;return s;}}throw Error('Cassette wildcard scan exceeded limit');
    case 0x70e2:s.de=0xf866;s.bc=0x0600|(s.bc&255);s.pc=0x70e7;break;
    case 0x70e7:for(let i=0;i<256;i++){s.a=read(s.de);cp(read(s.hl));if(!(s.f&0x40)){s.pc=0x70f5;return s;}s.hl=(s.hl+1)&65535;s.de=(s.de+1)&65535;s.bc=((((s.bc>>>8)-1)&255)<<8)|(s.bc&255);if(!(s.bc>>>8)){s.pc=0x70ef;return s;}}throw Error('Cassette filename comparison exceeded limit');
    case 0x70ef:s.hl=0x70ff;s.pc=0x710d;break;
    case 0x70f5:push(s.bc);s.hl=0x7106;call(0x710d,0x70fc);break;
    case 0x70fc:s.bc=pop();s.pc=0x70b8;break;
    default:throw new RangeError('Unsupported BASIC tape search entry');
  }
  return s;
}
