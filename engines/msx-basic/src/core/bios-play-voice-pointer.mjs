// PAL MSX1 BIOS GETVCP $0150, GETVC2 $0153 and internal $1477, bodies $1470–$1489.
// Machine-owned queue storage remains in the caller's 64 KiB memory.
export function getBiosPlayVoicePointer(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x0150,0x0153,0x1477].includes(s.pc))throw new RangeError('Expected GETVCP, GETVC2 or internal voice entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  const addhl=v=>{const a=s.hl,d=a+v;s.hl=d&65535;s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((a&0xfff)+(v&0xfff)>0xfff)?0x10:0)|(d>65535?1:0);};
  if(s.pc===0x0150)s.hl=(s.hl&0xff00)|2;else if(s.pc===0x0153)s.a=read(0xfb38);
  push(s.de);s.de=0xfb41;s.hl&=0xff;addhl(s.de);s.f=logic(s.a);
  if(s.a){s.de=37;do{addhl(s.de);const old=s.a;s.a=(old-1)&255;s.f=(s.f&1)|(s.a&0xa8)|(s.a===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;}while(s.a);}
  s.de=pop();s.pc=pop();return s;
}
