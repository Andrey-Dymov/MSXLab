// $4C93–$4CA8: select a math operator using the original precedence table.
// H_NTPL remains a machine hook at $FF6B.
export function selectBasicExpressionPrecedence(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x4c93)throw new RangeError('Unsupported operator precedence entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  s.f=cp(s.a,12);if(!(s.f&1)){s.pc=pop();return s;}
  s.hl=0x3d3b;s.de&=255;const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);
  s.a=s.bc>>>8;s.de=(read(s.hl)<<8)|(s.de&255);s.f=cp(s.a,s.de>>>8);if(!(s.f&1)){s.pc=pop();return s;}
  push(s.bc);s.bc=0x4c76;push(s.bc);s.a=s.de>>>8;push(0x4ca9);s.pc=0xff6b;return s;
}
