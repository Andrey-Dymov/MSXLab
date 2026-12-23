import { getBasicCharacter } from './get-basic-character.mjs';
// BASIC $4CE4–$4CFC: collect <, = and > operator flags.
export function scanBasicComparisonOperator(memory, registers, options={}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=b=>{const [,f]=sub(s.a,b);s.f=(f&~0x28)|(b&0x28);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x4ce4){s.de&=255;s.pc=0x4ce6;}
  if(s.pc!==0x4ce6)throw new RangeError('Unsupported comparison operator entry');
  for(let n=0;n<256;n++){
    [s.a,s.f]=sub(s.a,0xee);if(s.f&1){s.pc=0x4d08;return s;}cp(3);if(!(s.f&1)){s.pc=0x4d08;return s;}cp(1);
    {const a=s.a;s.a=((a<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(a>>>7);}
    s.a^=s.de>>>8;s.f=logic(s.a);cp(s.de>>>8);s.de=(s.a<<8)|(s.de&255);if(s.f&1){s.pc=0x4055;return s;}
    write(0xf69d,s.hl);write(0xf69e,s.hl>>>8);push(0x4cfb);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==0x4cfb)throw new Error('CHRGTR changed return address');
  }
  throw new Error('Comparison operator scan exceeded limit');
}
