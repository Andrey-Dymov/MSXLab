// BASIC $4F57–$4F62: convert a comparison result into BASIC truth value.
export function stepBasicComparisonResult(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b,c=0)=>{const d=a+b+c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x4f61){s.pc=0x4f75;return s;}
  if(s.pc!==0x4f57)throw new RangeError('Unsupported comparison result entry');
  {const old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);}
  [s.a,s.f]=add(s.a,s.a,s.f&1);s.bc=pop();s.a&=s.bc>>>8;s.f=logic(s.a)|0x10;[s.a,s.f]=add(s.a,255);[s.a,s.f]=sub(s.a,s.a,s.f&1);push(0x4f61);s.pc=0x2e9a;return s;
}
