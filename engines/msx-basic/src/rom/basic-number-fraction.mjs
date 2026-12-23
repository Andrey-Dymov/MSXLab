import { getBasicCharacter } from './get-basic-character.mjs';
import { getValueType } from './value-type.mjs';

// FIN decimal point and type-conversion wrapper: $334F–$3361, $3377–$3385.
// Calls into the separately translated numeric conversion routines are yielded.
export function stepBasicNumberFraction(memory, registers, { onCharacterHook } = {}) {
  const s = { ...registers };
  for (const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if (!Number.isInteger(s[name]) || s[name]<0 || s[name]>max) throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535), write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  switch(s.pc){
    case 0x334f: {
      push(0x3350);Object.assign(s,getValueType(memory));if(pop()!==0x3350)throw new Error('GETYPR changed return address');
      const old=s.bc&255,c=(old+1)&255;s.bc=(s.bc&0xff00)|c;
      s.f=(s.f&1)|(c&0xa8)|(c===0?0x40:0)|((old&15)===15?0x10:0)|(old===0x7f?4:0);
      if(c!==0){s.pc=0x331e;return s;}
      if(!(s.f&1)){s.pc=0x32b3;return s;}
      push(0x3358);s.pc=0x3377;return s;
    }
    case 0x3358:
      s.a=read(0xf7f6);s.f=logical(s.a);if(s.a===0)s.de&=0x00ff;s.pc=0x32b3;return s;
    case 0x3362: {
      push(0x3363);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));
      if(s.pc!==0x3363)throw new Error('CHRGTR changed return address');
      const af=pop();s.a=af>>>8;s.f=af&255;push(s.hl);s.hl=0x3297;push(s.hl);
      s.hl=0x2f8a;push(s.hl);push((s.a<<8)|s.f);s.pc=0x331e;return s;
    }
    case 0x3370:s.f=logical(s.a);
    case 0x3371:push(0x3374);s.pc=0x3377;return s;
    case 0x3374:
      push(0x3375);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));
      if(s.pc!==0x3375)throw new Error('CHRGTR changed return address');
      s.pc=0x331e;return s;
    case 0x3377:
      push(s.hl);push(s.de);push(s.bc);push((s.a<<8)|s.f);
      if(s.f&0x40){push(0x337e);s.pc=0x2fb2;return s;}
      s.pc=0x337e;return s;
    case 0x337e: {
      const af=pop();s.a=af>>>8;s.f=af&255;
      if(!(s.f&0x40)){push(0x3382);s.pc=0x303a;return s;}
      s.pc=0x3382;return s;
    }
    case 0x3382:
      s.bc=pop();s.de=pop();s.hl=pop();s.pc=pop();return s;
    default:throw new RangeError('Unsupported FIN fractional entry');
  }
}
