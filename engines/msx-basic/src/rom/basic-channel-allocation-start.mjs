// BASIC $7E6B–$7E93: compute file-table and heap layout before DCOMPR.
export function fileTableAddress(highMemory, userChannels) {
  if (!Number.isInteger(highMemory)||highMemory<0||highMemory>65535||!Number.isInteger(userChannels)||userChannels<0||userChannels>15)
    throw new RangeError('Expected a 16-bit address and 0–15 channels');
  return (highMemory-267*(userChannels+1))&65535;
}
export function stepBasicChannelAllocationStart(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const addHL=v=>{const before=s.hl,sum=before+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((before&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const sub=(v,carry=0)=>{const a=s.a,d=a-v-carry,n=d&255;s.f=(n&0xa8)|(n===0?0x40:0)|((a^v^d)&0x10)|(((a^v)&(a^n)&0x80)?4:0)|2|(d<0?1:0);s.a=n;};
  switch(s.pc){
    case 0x7e6b:push((s.a<<8)|s.f);s.hl=word(0xfc4a);s.de=0xfef5;s.pc=0x7e72;break;
    case 0x7e72:do{addHL(s.de);s.a=dec(s.a);}while(!(s.f&0x80));[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf674);s.bc=s.hl;s.hl=word(0xf672);s.a=s.hl&255;sub(s.bc&255);s.hl=(s.hl&0xff00)|s.a;s.a=s.hl>>>8;sub(s.bc>>>8,s.f&1);s.hl=(s.a<<8)|(s.hl&255);{const af=pop();s.a=af>>>8;s.f=af&255;}push(s.hl);push((s.a<<8)|s.f);s.bc=140;addHL(s.bc);s.bc=s.hl;s.hl=word(0xf6c2);addHL(s.bc);push(0x7e94);s.pc=0x20;break;
    default:throw new RangeError('Unsupported BASIC channel allocation entry');
  }
  return s;
}
