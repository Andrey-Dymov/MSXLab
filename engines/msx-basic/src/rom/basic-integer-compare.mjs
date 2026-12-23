// BASIC $2F4D–$2F5B: signed integer comparison using ROM sign helpers.
export function compareBasicIntegers(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2f4d)throw new RangeError('Unsupported integer comparison entry');
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const ret=()=>{s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;};
  const finish=()=>{const carry=s.f&1;s.a=carry?255:0;s.f=carry?0xbb:0x42;if(!s.a){s.a=1;s.f=0;}return ret();};
  s.a=(s.de>>>8)^(s.hl>>>8);s.f=logic(s.a);s.a=s.hl>>>8;
  if(s.f&0x80){const old=s.a;s.a=((old<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);return finish();}
  {const b=s.de>>>8;[,s.f]=sub(s.a,b);s.f=(s.f&~0x28)|(b&0x28);}
  if(s.f&0x40){s.a=s.hl&255;[s.a,s.f]=sub(s.a,s.de&255);if(s.f&0x40)return ret();}
  return finish();
}
