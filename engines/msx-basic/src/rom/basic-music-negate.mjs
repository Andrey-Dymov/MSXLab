// BASIC $5795–$579B: negate the DE music argument.
export function negateBasicMusicNumber(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x5795)throw new RangeError('Unsupported music negate entry');
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  s.a=0;s.f=0x44;[s.a,s.f]=sub(s.a,s.de&255);s.de=(s.de&0xff00)|s.a;[s.a,s.f]=sub(s.a,s.de>>>8,s.f&1);[s.a,s.f]=sub(s.a,s.de&255);s.de=(s.a<<8)|(s.de&255);s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
