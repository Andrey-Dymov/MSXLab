// FIN real exponent scaling and single-number boundary: $3322–$3333,
// $2FA2–$2FB1, $3346, $334C–$334E. Calls are separate ROM stages.
export function stepBasicNumberRealFinish(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  switch(s.pc){
    case 0x3322:
      s.a=read(0xf7f6);s.f=logic(s.a);if(s.a===0){s.pc=0x3334;return s;}
      s.a=s.de>>>8;[s.a,s.f]=sub(s.a,s.bc>>>8);[s.a,s.f]=add(s.a,s.de&255);[s.a,s.f]=add(s.a,0x40);write(0xf7f6,s.a);s.f=logic(s.a);
      if(s.f&0x80){push(0x3334);s.pc=0x334c;}else s.pc=0x3334;return s;
    case 0x334c:s.pc=0x4067;return s;
    case 0x2fa2:s.bc=0x32c5;s.de=0x8076;push(0x2fab);s.pc=0x2f21;return s;
    case 0x2fab:
      if(!(s.f&0x40)){s.pc=pop();return s;}
      s.hl=0x8000;s.de=pop();s.pc=0x2f99;return s;
    case 0x3346:s.pc=pop();return s;
    case 0x3347:push(0x334a);s.pc=0x273c;return s;
    case 0x334a:s.hl=pop();s.pc=pop();return s;
    case 0x3297:s.hl=pop();s.pc=pop();return s;
    default:throw new RangeError('Unsupported real FIN entry');
  }
}
