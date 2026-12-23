// BASIC $2F21–$2F4C with sign helpers $2E71–$2E7C: compare single values.
export function compareBasicSingle(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2f21)throw new RangeError('Unsupported single comparison entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=b=>{const [,f]=sub(s.a,b);s.f=(f&~0x28)|(b&0x28);};
  const ret=()=>{s.pc=pop();return s;};
  function signTail(complement){if(complement){s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;}const old=s.a;s.a=((old<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);const carry=s.f&1;s.a=carry?255:0;s.f=carry?0xbb:0x42;if(!s.a){s.a=1;s.f=0;}return ret();}
  function signDac(){s.a=read(0xf7f6);s.f=logic(s.a);if(!s.a)return ret();return signTail(false);}
  s.a=s.bc&255;s.f=logic(s.a);if(!s.a)return signDac();
  s.hl=0x2e77;push(s.hl);push(0x2f2d);signDac();if(s.pc!==0x2f2d)throw new Error('SIGN changed return address');s.a=s.bc&255;
  if(s.f&0x40){s.pc=pop();return signTail(true);}s.hl=0xf7f6;s.a^=read(s.hl);s.f=logic(s.a);s.a=s.bc&255;
  if(s.f&0x80){s.pc=pop();return signTail(true);}
  push(0x2f38);
  for(const v of [s.bc&255,s.bc>>>8,s.de&255,s.de>>>8]){s.a=v;if(s.hl!==0xf7f9)cp(read(s.hl));else [s.a,s.f]=sub(s.a,read(s.hl));if(!(s.f&0x40)){s.pc=pop();break;}if(s.hl===0xf7f9){s.hl=pop();s.hl=pop();return ret();}s.hl=(s.hl+1)&65535;}
  if(s.pc!==0x2f38)throw new Error('Comparison changed return address');{const a=s.a;s.a=(a>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);}s.a^=s.bc&255;s.f=logic(s.a);s.pc=pop();return signTail(true);
}
