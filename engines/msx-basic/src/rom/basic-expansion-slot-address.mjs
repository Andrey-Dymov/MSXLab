// BASIC $7E2A–$7E4A: map a slot-attribute index to slot ID and page address.
export function mapBasicExpansionSlot(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=(v,h=0)=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4)|h;};
  const rra=()=>{const old=s.a;s.a=(old>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);};
  const rrh=()=>{const old=s.hl>>>8,v=(old>>>1)|((s.f&1)<<7);s.hl=(v<<8)|(s.hl&255);s.f=logic(v)|(old&1);};
  if(s.pc===0x7e2a){const b=s.bc>>>8,d=64-b;s.a=d&255;s.f=(s.a&0xa8)|(s.a===0?0x40:0)|((64^b^d)&0x10)|(((64^b)&(64^s.a)&0x80)?4:0)|2|(d<0?1:0);s.pc=0x7e2d;}
  if(s.pc!==0x7e2d)throw new RangeError('Unsupported expansion slot entry');
  s.bc=(s.a<<8)|(s.bc&255);s.hl&=255;rra();rrh();rra();rrh();rra();rra();s.a&=3;s.f=logic(s.a,0x10);s.bc=(s.bc&0xff00)|s.a;s.a=s.bc>>>8;s.bc&=255;push(s.hl);
  s.hl=0xfcc1;const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);
  s.a&=0x0c;s.f=logic(s.a,0x10);s.a|=s.bc&255;s.f=logic(s.a);s.bc=(s.bc&0xff00)|s.a;s.a=read(s.hl);s.hl=pop();s.a|=s.bc&255;s.f=logic(s.a);s.pc=pop();return s;
}
