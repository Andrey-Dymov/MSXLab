// BASIC $5284–$52CD: copy LIST text, tracking quotes and DATA/REM status.
export function decodeBasicListText(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const rra=()=>{const a=s.a;s.a=(a>>>1)|((s.f&1)<<7);s.f=(s.f&0xc4)|(s.a&0x28)|(a&1);};
  const rla=()=>{const a=s.a;s.a=((a<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(a>>>7);};
  if(s.pc===0x5284){s.bc=0xf55e;s.de=0xff00|(s.de&255);s.a=0;s.f=0x44;write(0xf664,0);s.pc=0x5293;}
  for(let n=0;n<256;n++){
    if(s.pc===0x528f){s.bc=(s.bc+1)&65535;s.hl=(s.hl+1)&65535;const old=s.de>>>8,v=(old-1)&255;s.de=(v<<8)|(s.de&255);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;if(!v){s.pc=pop();return s;}s.pc=0x5293;}
    if(s.pc!==0x5293)throw new RangeError('Unsupported LIST text decoder entry');
    s.a=read(s.hl);s.f=logic(s.a);write(s.bc,s.a);if(!s.a){s.pc=pop();return s;}cp(0x0b);if(!(s.f&1)){cp(0x20);if(s.f&1){s.pc=0x5361;return s;}cp(0x22);if(s.f&0x40){s.a=read(0xf664)^1;s.f=logic(s.a);write(0xf664,s.a);s.a=0x22;}cp(0x3a);if(s.f&0x40){s.a=read(0xf664);rra();if(!(s.f&1)){rla();s.a&=0xfd;s.f=logic(s.a)|0x10;write(0xf664,s.a);}s.a=0x3a;}}
    s.f=logic(s.a);if(!(s.f&0x80)){s.pc=0x528f;continue;}
    s.a=read(0xf664);rra();if(s.f&1){s.pc=0x52f8;return s;}rra();rra();s.pc=(s.f&1)?0x52ce:0x530c;return s;
  }
  throw new Error('LIST text decoder exceeded buffer limit');
}
