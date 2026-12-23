// BASIC $51C9–$520D: WIDTH argument, validation and screen width updates.
// Argument evaluation, H_WIDT and each BIOS OUTDO call remain boundaries.
export function stepBasicWidth(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  const add=(a,b)=>{const d=a+b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^r)&0x80)?4:0)|(d>255?1:0)];};
  if(s.pc===0x51c9){push(0x51cc);s.pc=0x521c;return s;}
  if(s.pc===0x51cc){push(0x51cf);s.pc=0xff84;return s;}
  if(s.pc===0x51cf){s.f=logic(s.a)|0x10;if(s.a===0){s.pc=0x475a;return s;}s.a=read(0xfcb0);s.f=logic(s.a)|0x10;s.a=s.de&255;
    if(!(s.f&0x40)){s.f=cp(s.a,33);if(!(s.f&1)){s.pc=0x475a;return s;}}
    s.f=cp(s.a,41);if(!(s.f&1)){s.pc=0x475a;return s;}
    s.a=read(0xf3b0);s.f=cp(s.a,s.de&255);if(s.f&0x40){s.pc=pop();return s;}s.a=12;push(0x51ea);s.pc=0x0018;return s;}
  if(s.pc===0x51ea){s.a=s.de&255;write(0xf3b0,s.a);s.a=read(0xfcb0);const old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;s.a=s.de&255;write((s.f&0x40)?0xf3af:0xf3ae,s.a);s.a=12;push(0x5200);s.pc=0x0018;return s;}
  if(s.pc===0x5200||s.pc===0x5201){if(s.pc===0x5200)s.a=s.de&255;do{[s.a,s.f]=sub(s.a,14);}while(!(s.f&1));[s.a,s.f]=add(s.a,28);s.a^=255;s.f=(s.f&0xc5)|(s.a&0x28)|0x12;const old=s.a;s.a=(old+1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);[s.a,s.f]=add(s.a,s.de&255);write(0xf3b2,s.a);s.pc=pop();return s;}
  throw new RangeError('Unsupported WIDTH entry');
}
