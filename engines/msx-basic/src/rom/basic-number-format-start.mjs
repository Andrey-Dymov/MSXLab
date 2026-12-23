import { getValueType } from './value-type.mjs';
// $3425–$3432, $375F–$377A and $303A–$3057: prepare formatted output.
// Integer conversion, zero normalization and sign calculation are boundaries.
export function beginBasicNumberFormat(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x3425,0x3426,0x3042,0x3768,0x3772].includes(s.pc))throw new RangeError('Unsupported number format entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x3425||s.pc===0x3426){
    if(s.pc===0x3425){s.a=0;s.f=0x44;}push(0x3429);write(0xf69d,s.a);push((s.a<<8)|s.f);push(s.bc);push(s.de);push(0x3768);
    push(0x303b);Object.assign(s,getValueType(memory));if(pop()!==0x303b)throw new Error('GETYPR changed return address');
    if(s.f&1){if(s.f&0x40){s.pc=0x406d;return s;}if(s.f&0x80){push(0x3042);s.pc=0x2fc8;return s;}s.pc=0x3042;}
    else {if(pop()!==0x3768)throw new Error('Conversion changed return address');s.pc=0x3768;}
  }
  if(s.pc===0x3042){s.hl=0;setWord(0xf7fa,0);setWord(0xf7fc,0);s.a=0;write(0xf7fe,0);s.a=8;write(0xf663,s.a);if(pop()!==0x3768)throw new Error('Conversion changed return address');s.pc=0x3768;}
  if(s.pc===0x3768){s.hl=0x2d13;s.a=read(0xf7f6);s.f=logical(s.a)|0x10;if(s.a===0){push(0x3772);s.pc=0x2c5c;return s;}s.pc=0x3772;}
  if(s.pc!==0x3772)throw new Error('Unexpected format preparation state');
  s.de=pop();s.bc=pop();const af=pop();s.a=af>>>8;s.f=af&255;s.hl=0xf7c6;write(s.hl,0x20);
  if(pop()!==0x3429)throw new Error('Format preparation changed return address');s.a&=8;s.f=logical(s.a)|0x10;if(s.a!==0)write(s.hl,0x2b);
  [s.de,s.hl]=[s.hl,s.de];push(0x3433);s.pc=0x2ea1;return s;
}
