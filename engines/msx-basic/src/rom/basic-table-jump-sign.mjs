// BASIC $4F41–$4F56: indirect table jump and infix sign classification.
export function stepBasicTableJumpOrSign(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x4f41){const x=s.hl,y=s.bc,sum=x+y;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((x&0xfff)+(y&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.hl=(read(s.hl)<<8)|(s.bc&255);s.pc=s.hl;return s;}
  if(s.pc===0x4f47){const old=s.de>>>8,next=(old-1)&255;s.de=(next<<8)|(s.de&255);s.f=(s.f&1)|(next&0xa8)|(next===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
    for(const token of [0xf2,0x2d]){s.f=cp(s.a,token);if(s.a===token){s.pc=pop();return s;}}
    const n=(next+1)&255;s.de=(n<<8)|(s.de&255);s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((next&15)===15?0x10:0)|(next===0x7f?4:0);
    for(const token of [0x2b,0xf1]){s.f=cp(s.a,token);if(s.a===token){s.pc=pop();return s;}}
    s.hl=(s.hl-1)&65535;s.pc=pop();return s;}
  throw new RangeError('Unsupported table jump/sign entry');
}
