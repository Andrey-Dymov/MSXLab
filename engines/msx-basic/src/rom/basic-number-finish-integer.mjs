import { getValueType } from './value-type.mjs';
// FIN $331E–$3321, $3334–$3346. Noninteger, negation, rounding and
// single conversion are explicit boundaries until their ROM routines are ported.
export function finishBasicIntegerNumber(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x331e,0x3334,0x3339].includes(s.pc))throw new RangeError('Unsupported FIN finish entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const type=ret=>{push(ret);Object.assign(s,getValueType(memory));if(pop()!==ret)throw new Error('GETYPR changed return address');};
  if(s.pc===0x331e){type(0x331f);if(!(s.f&0x80)){s.pc=0x3322;return s;}}
  if(s.pc!==0x3339){const sign=pop();s.a=sign>>>8;s.f=sign&255;push(s.hl);
  if(s.f&0x40){push(0x3339);s.pc=0x2e86;return s;}}
  type(0x333a);if(!(s.f&1)){s.pc=0x3347;return s;}
  s.hl=pop();if(s.f&4){s.pc=pop();return s;}
  push(s.hl);s.hl=0x3297;push(s.hl);push(0x3346);s.pc=0x2fa2;return s;
}
