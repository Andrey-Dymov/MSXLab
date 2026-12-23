import { getBasicCharacter } from './get-basic-character.mjs';
// $4640–$4665: fetch a statement token and select its handler from ROM $392E.
// H_GONE is a machine hook; the selected handler and CHRGTR entry are boundaries.
export function dispatchBasicStatement(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const sub=(a,b)=>{const d=a-b,v=d&255;return [v,(v&0xa8)|(v===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^v)&0x80)?4:0)|2|(d<0?1:0)];};
  const cp=(a,b)=>{const [,f]=sub(a,b);return (f&~0x28)|(b&0x28);};
  if(s.pc===0x4640){push(0x4641);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==0x4641)throw new Error('CHRGTR changed return address');s.de=0x4601;push(s.de);if(s.f&0x40){s.pc=pop();return s;}push(0x4649);s.pc=0xff43;return s;}
  if(s.pc===0x4646){push(0x4649);s.pc=0xff43;return s;}
  if(s.pc!==0x4649)throw new RangeError('Unsupported statement-dispatch entry');
  s.f=cp(s.a,0x5f);if(s.a===0x5f){s.pc=0x55a7;return s;}
  [s.a,s.f]=sub(s.a,0x81);if(s.f&1){s.pc=0x4880;return s;}
  s.f=cp(s.a,0x58);if(!(s.f&1)){s.pc=0x51ad;return s;}
  const old=s.a;s.a=((old<<1)|(old>>>7))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(old>>>7);s.bc=s.a;
  [s.de,s.hl]=[s.hl,s.de];s.hl=0x392e;const sum=s.hl+s.bc;s.f=(s.f&0xc4)|(((sum&65535)>>>8)&0x28)|(((s.hl&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.hl=sum&65535;
  s.bc=(s.bc&0xff00)|read(s.hl);s.hl=(s.hl+1)&65535;s.bc=(read(s.hl)<<8)|(s.bc&255);push(s.bc);[s.de,s.hl]=[s.hl,s.de];s.pc=0x4666;return s;
}
