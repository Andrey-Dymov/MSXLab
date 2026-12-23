import { getBasicCharacter } from './get-basic-character.mjs';
import { getValueType } from './value-type.mjs';
// $4EFC–$4F0E and $4F10–$4F40: parse a function token and prepare
// its table dispatch. Argument evaluators, conversion and hooks are boundaries.
export function stepBasicFunctionTableDispatch(memory, registers, options = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x4efc){s.hl=(s.hl+1)&65535;const a=read(s.hl),d=a-0x81,r=d&255;s.a=r;s.f=(r&0xa8)|(r===0?0x40:0)|((a^0x81^d)&0x10)|(((a^0x81)&(a^r)&0x80)?4:0)|2|(d<0?1:0);s.bc&=255;const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);s.bc=s.a;push(s.bc);push(0x4f06);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==0x4f06)throw new Error('CHRGTR changed return address');s.a=s.bc&255;s.f=cp(s.a,5);if(!(s.f&1)){s.pc=0x4f21;return s;}push(0x4f0e);s.pc=0x4c62;return s;}
  if(s.pc===0x4f0e){push(0x4f0f);s.pc=0x0008;return s;}
  if(s.pc===0x4f10){push(0x4f13);s.pc=0x3058;return s;}
  if(s.pc===0x4f13){[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf7f8);const w=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=w;push(s.hl);[s.de,s.hl]=[s.hl,s.de];push(0x4f1d);s.pc=0x521c;return s;}
  if(s.pc===0x4f1d){[s.de,s.hl]=[s.hl,s.de];const w=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=w;s.pc=0x4f3b;return s;}
  if(s.pc===0x4f21){push(0x4f24);s.pc=0x4e87;return s;}
  if(s.pc===0x4f24){const w=word(s.sp);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=w;s.a=s.hl&255;s.f=cp(s.a,12);if(s.f&1)s.pc=0x4f37;else s.pc=0x4f2a;}
  if(s.pc===0x4f2a){s.f=cp(s.a,27);push(0x4f2f);s.pc=0xff75;return s;}
  if(s.pc===0x4f2f){if(!(s.f&1))s.pc=0x4f37;else{push(0x4f32);Object.assign(s,getValueType(memory));if(pop()!==0x4f32)throw new Error('GETYPR changed return address');push(s.hl);if(s.f&1){push(0x4f36);s.pc=0x303a;return s;}s.pc=0x4f36;}}
  if(s.pc===0x4f36){s.hl=pop();s.pc=0x4f37;}
  if(s.pc===0x4f37){s.de=0x4e99;push(s.de);s.pc=0x4f3b;}
  if(s.pc===0x4f3b){s.bc=0x39de;push(0x4f41);s.pc=0xff7a;return s;}
  throw new RangeError('Unsupported function table entry');
}
