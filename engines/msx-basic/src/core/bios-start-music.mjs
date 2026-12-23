// PAL MSX1 BIOS STRTMS $0099 -> $11C4–$11E1. This initializes music
// playback state; timer interrupt processing and PSG output are separate.
export function startBiosMusic(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(![0x0099,0x11c4].includes(s.pc))throw new RangeError('Expected STRTMS entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const logic=a=>{let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return(a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0);};
  s.a=read(0xfb3f);s.f=logic(s.a);if(s.a){s.pc=pop();return s;}
  s.hl=0xfb40;s.a=read(s.hl);s.f=logic(s.a);if(!s.a){s.pc=pop();return s;}
  {const old=s.a,v=(old-1)&255;write(s.hl,v);s.f=(s.f&1)|(v&0xa8)|(v===0?0x40:0)|((old&15)===0?0x10:0)|(old===0x80?4:0)|2;}
  s.hl=1;for(const address of [0xfb41,0xfb66,0xfb8b]){write(address,1);write(address+1,0);}s.a=7;write(0xfb3f,s.a);s.pc=pop();return s;
}
