// BASIC $5517–$5554: find referenced lines and convert tokens to pointers.
export function convertBasicLineNumberToPointer(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  const pop=()=>{const v=read(s.sp)|(read(s.sp+1)<<8);s.sp=(s.sp+2)&65535;return v;};
  const cp=b=>{const d=s.a-b,v=d&255;s.f=(v&0x80)|(b&0x28)|(v===0?0x40:0)|((s.a^b^d)&0x10)|(((s.a^b)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);};
  const logic=v=>{let b=v,p=0;while(b){p^=b&1;b>>>=1;}return (v&0xa8)|(v===0?0x40:0)|(p?0:4);};
  if(s.pc===0x5517){cp(0xa6);if(!(s.f&0x40))s.pc=0x552f;else{push(0x551c);s.pc=0x0010;return s;}}
  if(s.pc===0x551c){cp(0x89);if(!(s.f&0x40)){s.pc=0x5509;return s;}push(0x5521);s.pc=0x0010;return s;}
  if(s.pc===0x5521){cp(0x0e);if(!(s.f&0x40)){s.pc=0x5509;return s;}push(s.de);push(0x5529);s.pc=0x4771;return s;}
  if(s.pc===0x5529){s.a=(s.de>>>8)|(s.de&255);s.f=logic(s.a);if(!s.a){s.pc=0x5556;return s;}s.pc=0x5537;}
  if(s.pc===0x552f){cp(0x0e);if(!(s.f&0x40)){s.pc=0x5508;return s;}push(s.de);push(0x5537);s.pc=0x4771;return s;}
  if(s.pc===0x5537){push(s.hl);push(0x553b);s.pc=0x4295;return s;}
  if(s.pc===0x553b){s.bc=(s.bc-1)&65535;s.a=0x0d;if(s.f&1){s.pc=0x557c;return s;}push(0x5543);s.pc=0x7323;return s;}
  if(s.pc===0x5543){s.hl=0x555a;push(s.de);push(0x554a);s.pc=0x6678;return s;}
  if(s.pc===0x554a){s.hl=pop();push(0x554e);s.pc=0x3412;return s;}
  if(s.pc===0x554e){s.bc=pop();s.hl=pop();push(s.hl);push(s.bc);push(0x5555);s.pc=0x340a;return s;}
  throw new RangeError('Unsupported line number to pointer entry');
}
