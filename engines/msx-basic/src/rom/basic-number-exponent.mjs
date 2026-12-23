import { getBasicCharacter } from './get-basic-character.mjs';
import { getValueType } from './value-type.mjs';

// FIN exponent selection and digit parsing: $32D8–$32DC, $32F5–$331D.
// Calls into separately translated conversion and sign routines are yielded.
export function stepBasicNumberExponent(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const add=(a,b)=>{const d=a+b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|((~(a^b)&(a^v)&0x80)?4:0)|(d>255?1:0)];};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=(a,b)=>{const d=a-b,v=d&255;return(v&0x80)|(b&0x28)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const rlc=()=>{const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);};
  const chr=ret=>{push(ret);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==ret)throw new Error('CHRGTR changed return address');};
  switch(s.pc){
    case 0x28:
      Object.assign(s,getValueType(memory));if(pop()!==0x32d8)throw new Error('Unexpected GETYPR return');
      if(s.f&1){s.a=0;s.f=0x44;}else s.f=logic(s.a);
      push(0x32f9);s.pc=0x3377;return s;
    case 0x32f9:
      chr(0x32fa);push(s.de);s.de&=0xff;push(0x3300);s.pc=0x4f47;return s;
    case 0x3300:
      s.bc=(s.bc&0xff00)|(s.de>>>8);s.de=pop();s.pc=0x3302;return s;
    case 0x3302: {
      chr(0x3303);if(!(s.f&1)){
        const old=s.bc&255,c=(old+1)&255;s.bc=(s.bc&0xff00)|c;
        s.f=(s.f&1)|(c&0xa8)|(c===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);
        if(c===0){s.a=0;s.f=0x44;[s.a,s.f]=sub(s.a,s.de&255);s.de=(s.de&0xff00)|s.a;}
        s.pc=0x331e;return s;
      }
      s.a=s.de&255;s.f=cp(s.a,0x0c);
      if(!(s.f&1)){s.de=(s.de&0xff00)|0x80;s.pc=0x3302;return s;}
      rlc();rlc();[s.a,s.f]=add(s.a,s.de&255);rlc();[s.a,s.f]=add(s.a,read(s.hl));[s.a,s.f]=sub(s.a,0x30);s.de=(s.de&0xff00)|s.a;s.pc=0x3302;return s;
    }
    default:throw new RangeError('Unsupported FIN exponent entry');
  }
}
