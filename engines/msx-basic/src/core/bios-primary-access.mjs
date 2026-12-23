// PAL BIOS RAM templates RDPRIM $F380 and WRPRIM $F385, copied from ROM
// $7F27–$7F32. Only unchanged templates in the same page-3 slot are handled;
// secondary-slot registers, interrupts and execution timing remain external.
const rd = [0xd3,0xa8,0x5e,0x18,0x03];
const wr = [0xd3,0xa8,0x73,0x7a,0xd3,0xa8,0xc9];
export function executePrimarySlotAccess(bus, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0xf380&&s.pc!==0xf385)throw new RangeError('Expected RDPRIM or WRPRIM');
  const initial=bus.selection,target=s.a,restore=s.de>>>8;
  if((initial&0xc0)!==(target&0xc0)||(initial&0xc0)!==(restore&0xc0))throw new Error('Page 3 must stay in the same primary slot');
  for(const [i,value] of [...rd,...wr].entries())if(bus.read(0xf380+i)!==value)throw new Error('Primary-slot template was changed');
  if(s.pc===0xf385&&s.hl>=0xf388&&s.hl<=0xf38b)throw new Error('Write modifies the executing template');
  bus.select(target);
  if(s.pc===0xf380)s.de=(s.de&0xff00)|bus.read(s.hl);else bus.write(s.hl,s.de&255);
  s.a=restore;bus.select(restore);
  s.pc=bus.read(s.sp)|(bus.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
  return s;
}
