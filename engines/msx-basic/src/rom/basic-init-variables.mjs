// BASIC initialization $7CA0–$7CCE, after BIOS INIFNK and before allocation returns.
const ENDBUF=0xf660, NLONLY=0xf87c, BUFMIN=0xf55d, KBFMIN=0xf41e;
const CGTABL=0x0004, CGPNT_ADDRESS=0xf920, PRMSTK=0xf6e4, PRMPRV=0xf74c;
const STKTOP=0xf674, MEMSIZ=0xf672, VARTAB_HIGH=0xf6c3;
export function stepBasicInitVariables(memory, registers) {
  const s={...registers},read=p=>memory.read(p&65535),write=(p,v)=>memory.write(p&65535,v&255);
  const word=(p,v)=>{write(p,v);write(p+1,v>>>8);};
  if(s.pc!==0x7ca0)throw new RangeError('Unsupported BASIC initialization entry');
  s.a=0;s.f=0x44;write(ENDBUF,0);write(NLONLY,0);
  s.a=0x2c;write(BUFMIN,s.a);s.a=0x3a;write(KBFMIN,s.a);
  s.hl=read(CGTABL)|(read(CGTABL+1)<<8);word(CGPNT_ADDRESS,s.hl);
  s.hl=PRMSTK;word(PRMPRV,s.hl);word(STKTOP,s.hl);s.bc=200;
  const old=s.hl,sum=old+s.bc;s.hl=sum&65535;
  s.f=(s.f&0xc4)|((s.hl>>>8)&0x28)|(((old&0xfff)+(s.bc&0xfff)>0xfff)?0x10:0)|(sum>65535?1:0);
  word(MEMSIZ,s.hl);s.a=1;write(VARTAB_HIGH,s.a);
  s.sp=(s.sp-1)&65535;write(s.sp,0x7c);s.sp=(s.sp-1)&65535;write(s.sp,0xcf);s.pc=0x7e6b;
  return s;
}
