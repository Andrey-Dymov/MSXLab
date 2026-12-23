// BASIC $3074–$30B9: convert decimal DAC digits to a signed integer.
// Overflow returns via $30BA; integer negation $3221 is a boundary.
export function convertBasicRealIntegerDigits(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const inc=v=>{const r=(v+1)&255;s.f=(s.f&1)|(r&0xa8)|(r===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return r;};
  const rra=()=>{const old=s.a;s.a=(old>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(old&1);};
  const addhl=v=>{const x=s.hl,d=x+v;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((x&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  if(s.pc===0x3074){s.a=inc(s.a);s.bc=(s.a<<8)|(s.bc&255);s.de=0;s.bc&=0xff00;s.hl=(s.hl+1)&65535;
    for(let i=0;i<256;i++){s.a=s.bc&255;s.bc=(s.bc&0xff00)|inc(s.bc&255);rra();s.a=read(s.hl);if(s.f&1)s.hl=(s.hl+1)&65535;else for(let k=0;k<4;k++)rra();s.a&=15;s.f=logic(s.a)|0x10;setword(0xf7f0,s.hl);s.hl=s.de;
      for(const value of [null,null,'de',null]){addhl(value==='de'?s.de:s.hl);if(s.f&1){s.pc=pop();return s;}}
      s.de=s.a;addhl(s.de);if(s.f&1){s.pc=pop();return s;}[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf7f0);const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);if(b===0)break;if(i===255)throw new Error('Digit conversion exceeded loop limit');}
    s.hl=0x8000;push(0x30a6);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==0x30a6)throw new Error('DCOMPR changed return address');s.a=read(0xf7f6);if(s.f&1){s.pc=pop();return s;}if(s.f&0x40)s.pc=0x30b6;else{s.hl=pop();s.f=logic(s.a);if(!(s.f&0x80)){s.pc=pop();return s;}[s.de,s.hl]=[s.hl,s.de];push(0x30b3);s.pc=0x3221;return s;}}
  if(s.pc===0x30b3){[s.de,s.hl]=[s.hl,s.de];s.f=logic(s.a);s.pc=pop();return s;}
  if(s.pc===0x30b6){s.f=logic(s.a);if(!(s.f&0x80)){s.pc=pop();return s;}s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported real integer digit entry');
}
