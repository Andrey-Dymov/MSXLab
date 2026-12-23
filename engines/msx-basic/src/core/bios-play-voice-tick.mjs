import { getBiosPlayVoicePointer } from './bios-play-voice-pointer.mjs';

// PAL MSX1 BIOS music interrupt voice step $113B–$1149. One invocation
// decrements the selected voice counter; $114A handles an expired counter.
// This models no interrupt cadence and performs no PSG writes.
export function stepBiosPlayVoiceTick(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x113b)throw new RangeError('Expected BIOS music voice entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  s.bc=(s.a<<8)|(s.bc&255);push(0x113f);s.pc=0x0150;Object.assign(s,getBiosPlayVoicePointer(memory,s));
  if(s.pc!==0x113f)throw new Error('Voice pointer return changed');
  s.hl=(s.hl-1)&65535;s.de=(read(s.hl)<<8)|(s.de&255);s.hl=(s.hl-1)&65535;s.de=(s.de&0xff00)|read(s.hl);
  s.de=(s.de-1)&65535;write(s.hl,s.de);s.hl=(s.hl+1)&65535;write(s.hl,s.de>>>8);
  s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);s.pc=s.a?pop():0x114a;return s;
}
