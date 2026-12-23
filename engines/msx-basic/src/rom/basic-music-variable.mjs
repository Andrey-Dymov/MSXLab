// BASIC $575A–$5794: collect a variable reference in a music command.
export function stepBasicMusicVariable(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  if(s.pc===0x575a){push(0x575d);s.pc=0x56e8;return s;}
  if(s.pc===0x575d){s.de=0xf55e;push(s.de);s.bc=0x2800|(s.bc&255);push(0x5766);s.pc=0x64a8;return s;}
  if(s.pc===0x5766){if(s.f&1){s.pc=0x5773;}else s.pc=0x5768;}
  if(s.pc===0x5768){write(s.de,s.a);s.de=(s.de+1)&65535;cp(0x3b);if(s.f&0x40)s.pc=0x5776;else{push(0x5771);s.pc=0x56e8;return s;}}
  if(s.pc===0x5771){const b=((s.bc>>>8)-1)&255;s.bc=(b<<8)|(s.bc&255);s.pc=b?0x5768:0x5773;if(b)return s;}
  if(s.pc===0x5773){push(0x5776);s.pc=0x475a;return s;}
  if(s.pc===0x5776){s.hl=pop();s.pc=0x4e9b;return s;}
  if(s.pc===0x577a){push(0x577d);s.pc=0x575a;return s;}
  if(s.pc===0x577d){push(0x5780);s.pc=0x2f8a;return s;}
  if(s.pc===0x5780){[s.de,s.hl]=[s.hl,s.de];s.pc=pop();return s;}
  if(s.pc===0x5782){push(0x5785);s.pc=0x575a;return s;}
  if(s.pc===0x5785){s.a=read(0xfb3b);s.hl=read(0xfb3c)|(read(0xfb3d)<<8);const v=read(s.sp)|(read(s.sp+1)<<8);write(s.sp,s.hl);write(s.sp+1,s.hl>>>8);s.hl=v;push((s.a<<8)|s.f);s.bc=(s.bc&0xff00)|2;push(0x5792);s.pc=0x625e;return s;}
  if(s.pc===0x5792){s.pc=0x5679;return s;}
  throw new RangeError('Unsupported music variable entry');
}
