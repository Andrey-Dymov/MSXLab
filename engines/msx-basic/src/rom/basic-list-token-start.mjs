// BASIC $530C–$5335: identify a LIST token and prepare keyword lookup.
export function beginBasicListToken(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const setFlag=(mask,ret)=>{push(ret);s.a=read(0xf664)|mask;s.f=logic(s.a);write(0xf664,s.a);s.a=0;s.f=0x44;if(pop()!==ret)throw new Error('LIST flag return changed');};
  if(s.pc===0x530c){const a=s.a;s.a=((a<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(a>>>7);if(s.f&1){s.pc=0x52f8;return s;}s.a=read(s.hl);cp(0x84);if(s.f&0x40)setFlag(2,0x5315);cp(0x8f);if(s.f&0x40)setFlag(4,0x531a);s.pc=0x531a;}
  if(s.pc===0x531a){s.a=read(s.hl);{const old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);}const zero=!!(s.f&0x40);s.a=read(s.hl);if(zero){s.hl=(s.hl+1)&65535;s.a=read(s.hl)&0x7f;s.f=logic(s.a)|0x10;}s.pc=0x5323;}
  if(s.pc===0x5323){s.hl=(s.hl+1)&65535;cp(0xa1);if(s.f&0x40){s.bc=(s.bc-1)&65535;const old=s.de>>>8,v=(old+1)&255;s.de=(v<<8)|(s.de&255);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);}s.pc=0x532a;}
  if(s.pc===0x532a){push(s.hl);push(s.bc);push(s.de);push(0x5330);s.pc=0xff8e;return s;}
  if(s.pc===0x5330){s.hl=0x3a71;s.bc=(s.a<<8)|0x40;s.pc=0x5336;return s;}
  throw new RangeError('Unsupported LIST token entry');
}
