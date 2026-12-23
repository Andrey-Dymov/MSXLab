import { uppercaseAsciiAt } from './uppercase.mjs';
import { outputBasicStatementToken } from './basic-statement-token-output.mjs';
// $43E0–$4405: copy the CALL name, skipping graphics and unsupported bytes.
export function tokenizeBasicCallName(memory, registers, { maxSteps=65536 } = {}) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x43e0)throw new RangeError('Unsupported CALL tokenizer entry');
  if(!Number.isInteger(maxSteps)||maxSteps<1)throw new RangeError('maxSteps must be positive');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logical=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  const cp=(a,b)=>{const d=a-b;return(d&0x80)|(b&0x28)|(d===0?0x40:0)|((a^b^d)&0x10)|(((a^b)&(a^d)&0x80)?4:0)|2|(d<0?1:0);};
  for(let i=0;i<maxSteps;i++){
    s.hl=(s.hl+1)&65535;push(0x43e4);Object.assign(s,uppercaseAsciiAt(memory,s.hl));if(pop()!==0x43e4)throw new Error('Uppercase changed return address');s.f=logical(s.a)|0x10;
    if(s.a===0){s.pc=0x42c6;return s;}if(s.f&0x80)continue;
    s.f=cp(s.a,1);if(s.a===1){s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.f=logical(s.a)|0x10;if(s.a===0){s.pc=0x42c6;return s;}continue;}
    s.f=cp(s.a,0x20);
    if(s.a!==0x20){s.f=cp(s.a,0x3a);if(s.a===0x3a){s.pc=0x443a;return s;}s.f=cp(s.a,0x28);if(s.a===0x28){s.pc=0x443a;return s;}s.f=cp(s.a,0x30);}
    s.pc=0x43dd;Object.assign(s,outputBasicStatementToken(memory,s));if(s.pc!==0x43e0)return s;
  }
  throw new Error('CALL tokenizer exceeded maxSteps');
}
