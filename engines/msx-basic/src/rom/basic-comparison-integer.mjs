// BASIC $2E9A–$2EA0: sign-extend A to HL and store the integer in DAC.
export function prepareBasicComparisonInteger(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2e9a)throw new RangeError('Unsupported comparison integer entry');
  s.hl=(s.hl&0xff00)|s.a;const old=s.a;s.a=((old<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);
  const carry=s.f&1;s.a=carry?255:0;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(carry?0x13:2);s.hl=(s.a<<8)|(s.hl&255);s.pc=0x2f99;return s;
}
