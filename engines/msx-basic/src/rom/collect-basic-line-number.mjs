import { getBasicCharacter } from './get-basic-character.mjs';
// BASIC $475F–$479D. Hooks and character scanning reuse the translated $4666.
export function collectBasicLineNumber(memory, registers, { onCharacterHook, maxDigits=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x475f,0x4769,0x476a,0x4771].includes(s.pc))throw new RangeError('Unsupported line number entry');
  if(!Number.isInteger(maxDigits)||maxDigits<1)throw new RangeError('maxDigits must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  const sub=(a,b)=>{const d=a-b,r=d&255;return {a:r,f:(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0)};};
  const addHL=v=>{const old=s.hl,sum=old+v;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);};
  const char=ret=>{push(ret);Object.assign(s,getBasicCharacter(memory,s,{advance:true,onCharacterHook}));if(s.pc!==ret)throw new Error('CHRGTR changed return address');};
  const finish=()=>{s.pc=pop();return s;};
  if(s.pc===0x475f){s.a=read(s.hl);s.f=cp(s.a,0x2e);s.de=word(0xf6b5);if(s.a===0x2e)return getBasicCharacter(memory,s,{advance:true,onCharacterHook});s.pc=0x4769;}
  if(s.pc===0x4769){s.hl=(s.hl-1)&65535;s.pc=0x476a;}
  if(s.pc===0x476a){char(0x476b);s.f=cp(s.a,14);if(s.a!==14)s.f=cp(s.a,13);s.pc=0x4771;}
  if(s.pc===0x4771){s.de=word(0xf66a);if(s.f&0x40)return getBasicCharacter(memory,s,{advance:true,onCharacterHook});s.a=0;s.f=0x44;write(0xf668,0);s.de=0;s.hl=(s.hl-1)&65535;}
  for(let i=0;i<maxDigits;i++){
    char(0x4781);if(!(s.f&1))return finish();
    push(s.hl);push((s.a<<8)|s.f);s.hl=6552;push(0x4788);
    let v=sub(s.hl>>>8,s.de>>>8);if(v.a===0)v=sub(s.hl&255,s.de&255);s.a=v.a;s.f=v.f;
    if(pop()!==0x4788)throw new Error('DCOMPR changed return address');
    if(s.f&1){const af=pop();s.a=af>>>8;s.f=af&255;s.hl=pop();return finish();}
    s.hl=s.de;addHL(s.de);addHL(s.hl);addHL(s.de);addHL(s.hl);
    const af=pop();s.a=af>>>8;s.f=af&255;v=sub(s.a,0x30);s.a=v.a;s.f=v.f;
    s.de=s.a;addHL(s.de);[s.de,s.hl]=[s.hl,s.de];s.hl=pop();
  }
  throw new Error('Line number scan exceeded maxDigits');
}
