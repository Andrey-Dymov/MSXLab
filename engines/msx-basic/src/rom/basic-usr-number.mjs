import { getBasicCharacter } from './get-basic-character.mjs';
import { usrTableAddress } from './usr-table-address.mjs';
// BASIC $4FF4–$500D: read optional USR number and select its table entry.
export function selectBasicUsrNumber(memory, registers, options={}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const next=ret=>{push(ret);Object.assign(s,getBasicCharacter(memory,s,{...options,advance:true}));if(s.pc!==ret)throw new Error('CHRGTR changed return address');};
  if(s.pc===0x4ff4){next(0x4ff5);s.bc=0;cp(0x1b);if(s.f&1){cp(0x11);if(!(s.f&1)){next(0x5001);s.a=read(0xf66a);s.f=logic(s.a);const a=s.a;s.a=((a<<1)|(s.f&1))&255;s.f=(s.f&0xc4)|(s.a&0x28)|(a>>>7);s.bc=s.a;}}s.pc=0x5007;}
  if(s.pc!==0x5007)throw new RangeError('Unsupported USR number entry');
  Object.assign(s,usrTableAddress({bc:s.bc,hl:s.hl,flags:s.f}));s.pc=pop();return s;
}
