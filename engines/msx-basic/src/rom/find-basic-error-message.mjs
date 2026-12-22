import { skipBasicStatement } from './skip-basic-statement.mjs';

// BASIC $40F1–$40FF: locate an error message and prepare H_ERRF.
// The error table and H_CHRG are supplied by the machine memory/environment.
export function findBasicErrorMessage(memory, registers, { onCharacterHook } = {}) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  const push=value=>{s.sp=(s.sp-1)&65535;write(s.sp,value>>>8);s.sp=(s.sp-1)&65535;write(s.sp,value);};
  for(let i=0;i<256;i++){
    push(0x40f4);Object.assign(s,skipBasicStatement(memory,s,{entry:0x485d,onCharacterHook}));
    if(s.pc!==0x40f4)throw new Error('Statement scanner changed its return address');
    s.hl=(s.hl+1)&65535;
    const old=s.de&255,next=(old-1)&255;s.de=(s.de&0xff00)|next;
    s.f=(s.f&1)|(next&0xa8)|(next===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;
    if(next===0){
      push(s.hl);const message=word(s.sp);s.hl=word(0xf6b3);setWord(s.sp,s.hl);s.hl=message;
      push(0x4100);s.pc=0xff02;return s;
    }
  }
  throw new Error('Error message scan exceeded 256 entries');
}
