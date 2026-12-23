import { placeBasicNumberSeparator } from './basic-number-format-separator.mjs';
// BASIC $36DB–$3709: extract five decimal digits from integer DAC.
export function writeBasicIntegerFormatDigits(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x36db)throw new RangeError('Unsupported integer formatting entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b,c=0)=>{const d=a-b-c,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const inc=v=>{const n=(v+1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===15?0x10:0)|(v===0x7f?4:0);return n;};
  const dec=v=>{const n=(v-1)&255;s.f=(s.f&1)|(n&0xa8)|(n===0?0x40:0)|((v&15)===0?0x10:0)|(v===0x80?4:0)|2;return n;};
  const separator=ret=>{push(ret);s.pc=0x36a0;Object.assign(s,placeBasicNumberSeparator(memory,s));if(s.pc!==ret)throw new Error('Digit separator changed return address');};
  push(s.de);s.de=0x3710;s.a=5;
  for(let n=0;n<5;n++){
    separator(0x36e4);push(s.bc);push((s.a<<8)|s.f);push(s.hl);[s.de,s.hl]=[s.hl,s.de];s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);push(s.bc);s.hl=(s.hl+1)&65535;
    {const v=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;}[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf7f8);s.bc=(0x2f00)|(s.bc&255);
    for(let i=0;i<65537;i++){
      s.bc=(inc(s.bc>>>8)<<8)|(s.bc&255);[s.a,s.f]=sub(s.hl&255,s.de&255);s.hl=(s.hl&0xff00)|s.a;[s.a,s.f]=sub(s.hl>>>8,s.de>>>8,s.f&1);s.hl=(s.a<<8)|(s.hl&255);if(s.f&1)break;
      if(i===65536)throw new Error('Decimal division exceeded limit');
    }
    const old=s.hl,sum=old+s.de;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.de&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);write(0xf7f8,s.hl);write(0xf7f9,s.hl>>>8);
    s.de=pop();s.hl=pop();write(s.hl,s.bc>>>8);s.hl=(s.hl+1)&65535;const af=pop();s.a=af>>>8;s.f=af&255;s.bc=pop();s.a=dec(s.a);
  }
  separator(0x370d);write(s.hl,s.a);s.de=pop();s.pc=pop();return s;
}
