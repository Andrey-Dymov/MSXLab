// PAL MSX1 BIOS keyboard matrix scan $0D12–$0D32. Port callbacks are the
// external PPI; hot-break handling and OLDKEY comparison remain boundaries.
export function scanBiosKeyboardMatrix(memory, registers, ports) {
  const s={...registers};
  if(s.pc!==0x0d12)throw new RangeError('Expected BIOS matrix scan entry');
  const parity=a=>{a^=a>>>4;a^=a>>>2;a^=a>>>1;return !(a&1);};
  const logic=a=>(a&0xa8)|(a===0?0x40:0)|(parity(a)?4:0);
  let c=ports.read(0xaa)&0xf0;s.a=c;s.f=logic(c)|0x10;
  let hl=0xfbe5;
  for(let b=11;b;b--){ports.write(0xaa,c);s.a=ports.read(0xa9)&255;memory.write(hl,s.a);hl=(hl+1)&65535;c=(c+1)&255;}
  s.bc=c;s.hl=hl;s.a=memory.read(0xfbb0);s.f=logic(s.a)|0x10;
  if(!s.a){s.pc=0x0d3a;return s;}
  s.a=memory.read(0xfbeb);
  const d=s.a-0xe8,v=d&255;
  s.f=(v&0x80)|(0xe8&0x28)|(v===0?0x40:0)|((s.a^0xe8^d)&0x10)|(((s.a^0xe8)&(s.a^v)&0x80)?4:0)|2|(d<0?1:0);
  s.pc=v===0?0x0d33:0x0d3a;return s;
}
