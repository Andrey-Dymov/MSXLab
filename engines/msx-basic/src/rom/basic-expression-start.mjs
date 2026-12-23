import { checkBasicStackWords } from './basic-stack-words-check.mjs';
// $4C64–$4C72: prepare expression precedence, stack and H_FRME hook.
export function beginBasicExpression(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const write=(p,v)=>memory.write(p&65535,v&255),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x4c64){s.hl=(s.hl-1)&65535;s.pc=0x4c65;}
  if(s.pc===0x4c65){s.de&=255;s.pc=0x4c67;}
  if(s.pc===0x4c67){push(s.de);s.bc=(s.bc&0xff00)|1;push(0x4c6d);s.pc=0x625e;Object.assign(s,checkBasicStackWords(memory,s));if(s.pc!==0x4c6d)return s;}
  if(s.pc===0x4c6d){push(0x4c70);s.pc=0xff66;return s;}
  if(s.pc===0x4c70){push(0x4c73);s.pc=0x4dc7;return s;}
  throw new RangeError('Unsupported expression entry');
}
