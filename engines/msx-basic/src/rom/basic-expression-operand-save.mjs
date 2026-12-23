// $4CA9–$4CE3: classify operator type, preserve the left DAC operand and
// arrange evaluation of the right operand. Integer coercion $4CFD is a boundary.
export function saveBasicExpressionOperand(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4ca9&&s.pc!==0x4cb3)throw new RangeError('Unsupported operand-save entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x4ca9){s.f=cp(s.a,0x51);if(s.f&1){s.pc=0x4cfd;return s;}s.a&=0xfe;s.f=logical(s.a)|0x10;s.f=cp(s.a,0x7a);if(s.f&0x40){s.pc=0x4cfd;return s;}}
  s.hl=0xf7f8;s.a=read(0xf663);[s.a,s.f]=sub(s.a,3);if(s.f&0x40){s.pc=0x406d;return s;}
  s.f=logical(s.a);s.hl=word(0xf7f8);push(s.hl);
  if(!(s.f&0x80)){s.hl=word(0xf7f6);push(s.hl);if(s.f&4){s.hl=word(0xf7fc);push(s.hl);s.hl=word(0xf7fa);push(s.hl);}}
  [s.a,s.f]=add(s.a,3);s.bc=(s.a<<8)|(s.de&255);push(s.bc);s.bc=0x4d22;push(s.bc);s.hl=word(0xf69d);s.pc=0x4c67;return s;
}
