// FIN $3386–$33A8: handle a digit and prepare the accumulator update.
// Stops at $32B3 for a leading zero, $3377 for type conversion, or RST GETYPR $28.
export function beginBasicNumberDigit(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x3386,0x339d].includes(s.pc))throw new RangeError('Unsupported digit entry');
  const write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const parity=v=>{v^=v>>>4;v^=v>>>2;v^=v>>>1;return !(v&1);};
  const logical=v=>(v&0xa8)|(v===0?0x40:0)|(parity(v)?4:0);
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  let old;
  if(s.pc===0x3386){
  [s.a,s.f]=sub(s.a,0x30);
  if(s.a===0){s.a|=s.bc&255;s.f=logical(s.a);if(s.a!==0){s.a&=s.de>>>8;s.f=logical(s.a)|0x10;if(s.a===0){s.pc=0x32b3;return s;}}}
  let d=(s.de>>>8);old=d;d=(d+1)&255;s.de=(d<<8)|(s.de&255);s.f=(s.f&1)|(d&0xa8)|(d===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);
  s.a=d;[,s.f]=sub(s.a,7);
  if(s.a===7){s.f=logical(s.a);push(0x339d);s.pc=0x3377;return s;}
  }
  push(s.de);[s.a,s.f]=add(s.bc>>>8,s.bc&255);old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);s.bc=(s.a<<8)|(s.bc&255);
  push(s.bc);push(s.hl);s.a=memory.read(s.hl);[s.a,s.f]=sub(s.a,0x30);push((s.a<<8)|s.f);push(0x33a9);s.pc=0x28;return s;
}
