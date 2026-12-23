// $62AA–$62B9: initialize the default variable type table after H_LOPD.
export function initializeBasicDefaultTypes(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const write=(p,v)=>memory.write(p&65535,v&255),push=v=>{s.sp=(s.sp-1)&65535;write(s.sp,v>>>8);s.sp=(s.sp-1)&65535;write(s.sp,v);};
  if(s.pc===0x62aa){s.bc=0x1a00|(s.bc&255);s.hl=0xf6ca;push(0x62b2);s.pc=0xfed5;return s;}
  if(s.pc!==0x62b2)throw new RangeError('Unsupported default-type entry');
  let b=s.bc>>>8;do{write(s.hl,8);s.hl=(s.hl+1)&65535;b=(b-1)&255;s.bc=(b<<8)|(s.bc&255);}while(b!==0);
  push(0x62ba);s.pc=0x2c24;return s;
}
