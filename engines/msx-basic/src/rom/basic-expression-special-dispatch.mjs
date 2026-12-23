// BASIC $4DDC–$4DFC: classify nonnumeric expression tokens after H_EVAL.
export function dispatchBasicExpressionSpecial(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4ddc)throw new RangeError('Unsupported expression token entry');
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  let old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);if(s.a===0){s.pc=0x4efc;return s;}
  old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
  for(const [token,target] of [[0xf1,0x4dc7],[0xf2,0x4e8d],[0x22,0x6636],[0xe0,0x4f63],[0x26,0x4eb8],[0xe2,0x4dfd]]){s.f=cp(s.a,token);if(s.a===token){s.pc=target;return s;}}
  s.pc=0x4e07;return s;
}
