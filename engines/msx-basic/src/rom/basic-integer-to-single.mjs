// BASIC $2FC8–$302F: signed integer to its decimal single-precision DAC.
// This mirrors the ROM digit-extraction loop and its stack/memory effects.
export function convertBasicIntegerToSingle(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x2fc8,0x2fcb,0x2fcc].includes(s.pc))throw new RangeError('Unsupported integer conversion entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b,c=0)=>{const d=a+b+c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const addHL=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  if(s.pc===0x2fc8)s.hl=word(0xf7f8);if(s.pc!==0x2fcc)s.a=s.hl>>>8;s.f=logical(s.a);push((s.a<<8)|s.f);
  if(s.f&0x80){push(0x2fd1);s.a=0;s.f=0x44;s.bc&=0xff00;[s.a,s.f]=sub(s.a,s.hl&255);s.hl=(s.hl&0xff00)|s.a;s.a=s.bc&255;[s.a,s.f]=sub(s.a,s.hl>>>8,s.f&1);s.hl=(s.a<<8)|(s.hl&255);setWord(0xf7f8,s.hl);s.a=2;write(0xf663,2);if(pop()!==0x2fd1)throw new Error('Integer negation return changed');}
  push(0x2fd4);s.a=4;write(0xf663,4);if(pop()!==0x2fd4)throw new Error('Type setup return changed');[s.de,s.hl]=[s.hl,s.de];s.hl=0;setWord(0xf7f6,0);setWord(0xf7f8,0);s.a=(s.de>>>8)|(s.de&255);s.f=logical(s.a);
  if(s.a===0){const af=pop();s.a=af>>>8;s.f=af&255;s.pc=pop();return s;}
  s.bc=0x0500;s.hl=0xf7f7;push(s.hl);s.hl=0x3030;let steps=0;
  for(;;){
    s.a=0xff;push(s.de);s.de=(s.de&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl+1)&65535;
    {const v=word(s.sp);setWord(s.sp,s.hl);s.hl=v;}push(s.bc);
    do{if(++steps>maxSteps)throw new Error('Integer conversion exceeded maxSteps');s.bc=s.hl;addHL(s.de);s.a=inc(s.a);}while(s.f&1);
    s.hl=s.bc;s.bc=pop();s.de=pop();[s.de,s.hl]=[s.hl,s.de];let c=s.bc&255;c=inc(c);c=dec(c);s.bc=(s.bc&0xff00)|c;
    if(c===0){s.f=logical(s.a);if(s.a!==0){push((s.a<<8)|s.f);s.a=0x40;[s.a,s.f]=add(s.a,s.bc>>>8);write(0xf7f6,s.a);const af=pop();s.a=af>>>8;s.f=af&255;}}
    if(!(c===0&&s.a===0)){
      c=inc(s.bc&255);s.bc=(s.bc&0xff00)|c;{const v=word(s.sp);setWord(s.sp,s.hl);s.hl=v;}push((s.a<<8)|s.f);s.a=c;const old=s.a;s.a=(old>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);
      if(s.f&1){const af=pop();s.a=af>>>8;s.f=af&255;for(let j=0;j<4;j++)[s.a,s.f]=add(s.a,s.a);write(s.hl,s.a);}else{const af=pop();s.a=af>>>8;s.f=af&255;s.a|=read(s.hl);s.f=logical(s.a);write(s.hl,s.a);s.hl=(s.hl+1)&65535;}
      {const v=word(s.sp);setWord(s.sp,s.hl);s.hl=v;}
    }
    s.a=(s.de>>>8)|(s.de&255);s.f=logical(s.a);if(s.a===0)break;
    const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);if(b===0)break;
  }
  s.hl=pop();const af=pop();s.a=af>>>8;s.f=af&255;if(!(s.f&0x80)){s.pc=pop();return s;}
  s.hl=0xf7f6;s.a=read(s.hl);s.f=logical(s.a);if(s.a!==0){s.a^=0x80;s.f=logical(s.a);write(s.hl,s.a);}s.pc=pop();return s;
}
