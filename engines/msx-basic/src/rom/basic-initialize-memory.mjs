// $62BA–$62DA and RESTORE default path $63C9–$63CE/$63DD–$63E2.
export function initializeBasicMemory(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x62ba)throw new RangeError('Unsupported BASIC memory initialization entry');
  const read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=p=>read(p)|(read(p+1)<<8),setWord=(p,v)=>{write(p,v);write(p+1,v>>>8);},push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);},pop=()=>{const v=word(s.sp);s.sp=(s.sp+2)&65535;return v;};
  s.a=0;s.f=0x44;write(0xf6bb,0);s.hl=0;setWord(0xf6b9,0);setWord(0xf6c0,0);s.hl=word(0xf672);setWord(0xf69b,s.hl);
  push(0x62cf);[s.de,s.hl]=[s.hl,s.de];s.hl=word(0xf676);s.hl=(s.hl-1)&65535;setWord(0xf6c8,s.hl);[s.de,s.hl]=[s.hl,s.de];if(pop()!==0x62cf)throw new Error('RESTORE changed return address');
  s.hl=word(0xf6c2);setWord(0xf6c4,s.hl);setWord(0xf6c6,s.hl);push(0x62db);s.pc=0x6c1c;return s;
}
