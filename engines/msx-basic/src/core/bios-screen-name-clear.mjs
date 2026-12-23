import { prepareBiosVramWriteAddress } from './bios-vram-set-write.mjs';

// INIT32 $0564 and BIOS $077E–$0791: choose text name table and fill count.
// Interrupt delivery and the later cursor/line-table initialization are external.
export function beginBiosScreenNameClear(memory, registers, vdp) {
  const s={...registers};
  if(s.pc!==0x0564 && s.pc!==0x077e)throw new RangeError('Expected INIT32 clear call or name-table clear');
  const read=p=>memory.read(p&0xffff),write=(p,v)=>memory.write(p&0xffff,v&255);
  const push=v=>{s.sp=(s.sp-1)&0xffff;write(s.sp,v>>>8);s.sp=(s.sp-1)&0xffff;write(s.sp,v);};
  if(s.pc===0x0564)push(0x0567);
  s.a=read(0xfcaf);let bits=s.a,parity=0;while(bits){parity^=bits&1;bits>>>=1;}
  s.f=(s.a&0xa8)|(s.a===0?0x40:0)|(parity?0:4)|0x10; // AND A sets H
  s.hl=read(0xf922)|(read(0xf923)<<8);s.bc=s.a===0?960:768;s.a=0x20;
  push(0x0792); // CALL $0815
  push((s.a<<8)|s.f); // PUSH AF at $0815
  push(0x0819); // CALL SETW
  s.pc=0x07df;
  return prepareBiosVramWriteAddress(memory,s,vdp);
}
