// BASIC $54AF–$54E9: check the new range and rewrite line numbers.
export function stepBasicRenumRewrite(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=()=>{const old=s.hl,sum=old+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  if(s.pc===0x54af){add();if(s.f&1){s.pc=0x475a;return s;}[s.de,s.hl]=[s.hl,s.de];push(s.hl);s.hl=0xfff9;push(0x54b9);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x54b9)throw new Error('DCOMPR changed return address');s.hl=pop();if(s.f&1){s.pc=0x475a;return s;}s.pc=0x54bd;}
  if(s.pc===0x54bd){push(s.de);s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);[s.de,s.hl]=[s.hl,s.de];s.pc=0x54c4;}
  if(s.pc===0x54c4){s.de=pop();if(!(s.f&0x40)){s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.a|=read(s.hl);s.f=logic(s.a);s.hl=(s.hl-1)&65535;[s.de,s.hl]=[s.hl,s.de];if(!(s.f&0x40)){s.pc=0x54af;return s;}}s.pc=0x54ce;}
  if(s.pc===0x54ce){push(s.bc);push(0x54d2);s.pc=0x54f6;return s;}
  if(s.pc===0x54d2){s.bc=pop();s.de=pop();s.hl=pop();s.pc=0x54d5;}
  if(s.pc===0x54d5){push(s.de);s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);if(s.f&0x40){s.pc=0x54f1;return s;}[s.de,s.hl]=[s.hl,s.de];const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;[s.de,s.hl]=[s.hl,s.de];s.hl=(s.hl+1)&65535;write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);[s.de,s.hl]=[s.hl,s.de];add();[s.de,s.hl]=[s.hl,s.de];s.hl=pop();s.pc=0x54d5;return s;}
  throw new RangeError('Unsupported RENUM rewrite entry');
}
