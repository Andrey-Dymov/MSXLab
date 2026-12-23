import { getValueType } from './value-type.mjs';
// $5F5D–$5FB9: lookup result, missing-value handling
// and allocation preparation. Memory relocation $6250 is a boundary.
export function finishBasicVariableSearch(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255),word=p=>read(p)|(read(p+1)<<8),setword=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;},exchange=()=>{const v=word(s.sp);setword(s.sp,s.hl);s.hl=v;};
  const sub=(a,b)=>{const d=a-b,r=d&255;return [r,(r&0xa8)|(r===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^r)&0x80)?4:0)|2|(d<0?1:0)];};
  const compare=ret=>{push(ret);[s.a,s.f]=sub(s.hl>>>8,s.de>>>8);if(s.a===0)[s.a,s.f]=sub(s.hl&255,s.de&255);if(pop()!==ret)throw new Error('DCOMPR changed return address');};
  if(s.pc===0x5f5d){push(0x5f60);s.pc=0x5ea4;return s;}
  if(s.pc===0x5f60){s.pc=pop();return s;}
  if(s.pc===0x5f66){s.hl=pop();exchange();push(s.de);s.de=0x5f60;compare(0x5f6d);if(s.f&0x40)s.pc=0x5f61;else{s.de=0x4e9e;compare(0x5f73);s.de=pop();if(s.f&0x40)s.pc=0x5fa7;else s.pc=0x5f76;}}
  if(s.pc===0x5f61){s.de=(s.a<<8)|s.a;s.bc=pop();exchange();s.pc=pop();return s;}
  if(s.pc===0x5f76){exchange();push(s.hl);push(s.bc);s.a=read(0xf663);s.bc=(s.bc&0xff00)|s.a;push(s.bc);s.bc&=255;s.bc=(s.bc+3)&65535;s.hl=word(0xf6c6);push(s.hl);const x=s.hl,sum=x+s.bc;s.hl=sum&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((x&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);s.bc=pop();push(s.hl);push(0x5f8d);s.pc=0x6250;return s;}
  if(s.pc===0x5f8d){s.hl=pop();setword(0xf6c6,s.hl);s.hl=s.bc;setword(0xf6c4,s.hl);s.pc=0x5f96;}
  if(s.pc===0x5f96){let done=false;for(let i=0;i<65536;i++){s.hl=(s.hl-1)&65535;write(s.hl,0);compare(0x5f9a);if(s.f&0x40){done=true;break;}}if(!done)throw new Error('BASIC variable clearing exceeded 64 KiB');s.de=pop();write(s.hl,s.de&255);s.hl=(s.hl+1)&65535;s.de=pop();write(s.hl,s.de&255);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);[s.de,s.hl]=[s.hl,s.de];s.pc=0x5fa4;}
  if(s.pc===0x5fa4){s.de=(s.de+1)&65535;s.hl=pop();s.pc=pop();return s;}
  if(s.pc===0x5fa7){write(0xf7f6,s.a);s.hl=(s.a<<8)|s.a;setword(0xf7f8,s.hl);push(0x5fb0);Object.assign(s,getValueType(memory));if(pop()!==0x5fb0)throw new Error('GETYPR changed return address');if(s.f&0x40){s.hl=0x3fd6;setword(0xf7f8,s.hl);}s.pc=0x5fb8;}
  if(s.pc===0x5fb8){s.hl=pop();s.pc=pop();return s;}
  throw new RangeError('Unsupported variable-result entry');
}
