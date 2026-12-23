// PAL BASIC CLPRIM/CLPRM1 templates $7F33–$7F40, copied to RAM
// at $F38C–$F399. The called IX procedure runs outside this model.
// Interrupts, expanded slots, timing and altered/self-modifying templates
// remain external. The active template must stay accessible in page 3.
const template = [0xd3,0xa8,0x08,0xcd,0x98,0xf3,0x08,0xf1,0xd3,0xa8,0x08,0xc9,0xdd,0xe9];
function validate(bus, s, pc) {
  for(const [name,max] of [['pc',65535],['sp',65535],['ix',65535],['af2',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==pc)throw new RangeError('Unexpected primary-slot call entry');
  for(const [i,value] of template.entries())if(bus.read(0xf38c+i)!==value)throw new Error('Primary-slot call template was changed');
}
function exchange(s) { const af=(s.a<<8)|s.f;s.a=s.af2>>>8;s.f=s.af2&255;s.af2=af; }
export function beginPrimarySlotCall(bus, registers) {
  const s={...registers};validate(bus,s,0xf38c);
  if((bus.selection&0xc0)!==(s.a&0xc0))throw new Error('Page 3 must stay in the same primary slot');
  if ([((s.sp-1)&65535),((s.sp-2)&65535)].some(address=>address>=0xf38c&&address<=0xf399)) throw new Error('Stack modifies the executing template');
  bus.select(s.a);exchange(s);
  s.sp=(s.sp-1)&65535;bus.write(s.sp,0xf3);s.sp=(s.sp-1)&65535;bus.write(s.sp,0x92);
  s.pc=s.ix;return s;
}
export function finishPrimarySlotCall(bus, registers) {
  const s={...registers};validate(bus,s,0xf392);exchange(s);
  const restore=bus.read(s.sp)|(bus.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
  if((bus.selection&0xc0)!==((restore>>>8)&0xc0))throw new Error('Page 3 must stay in the same primary slot');
  s.a=restore>>>8;s.f=restore&255;bus.select(s.a);exchange(s);
  s.pc=bus.read(s.sp)|(bus.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
