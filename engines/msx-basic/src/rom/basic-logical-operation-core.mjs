import { orWord, andWord, xorWord } from './logic-word.mjs';
import { equivalenceByte } from './equivalence-byte.mjs';
import { implicationWord } from './implication-word.mjs';
// BASIC $4F91–$4F96, $4F9B–$4FA0, $4FA5–$4FAA, $4FB3–$4FC0.
export function executeBasicLogicalOperation(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const h=s.hl>>>8,l=s.hl&255,d=s.de>>>8,e=s.de&255;
  let result;
  switch(s.pc){case 0x4f91:result=orWord(h,l,d,e);break;case 0x4f9b:result=andWord(h,l,d,e);break;case 0x4fa5:result=xorWord(h,l,d,e);break;case 0x4fb3:result=equivalenceByte(h,d);break;case 0x4fb7:result=implicationWord(h,l,d,e);break;default:throw new RangeError('Unsupported logical operation core entry');}
  s.a=result.a;s.f=result.f;if(result.l!==undefined)s.hl=(s.hl&0xff00)|result.l;
  s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
