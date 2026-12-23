// BASIC READ scan for the next DATA statement, $4C40–$4C5E.
// Statement scanning and CHRGTR remain separate calls.
export function readDataLineHeader(memory, endMarkerAddress) {
  const read = address => memory.read(address & 0xffff);
  const next = (endMarkerAddress + 1) & 0xffff;
  if ((read(next) | read(next + 1)) === 0) return { ended: true };
  const lineAddress = (next + 2) & 0xffff;
  return { ended: false, lineNumber: read(lineAddress) | (read(lineAddress + 1) << 8), textAddress: (lineAddress + 1) & 0xffff };
}

export function stepBasicReadScan(memory, registers) {
  const s = {...registers};
  const read = address => memory.read(address & 0xffff);
  const write = (address,value) => memory.write(address & 0xffff,value & 255);
  const call = (address,ret) => { s.sp=(s.sp-1)&65535;write(s.sp,ret>>>8);s.sp=(s.sp-1)&65535;write(s.sp,ret);s.pc=address; };
  const logic = a => { let p=a;p^=p>>>4;p^=p>>>2;p^=p>>>1;return (a&0xa8)|(a===0?0x40:0)|(!(p&1)?4:0); };
  const cp = b => {const a=s.a,d=a-b,v=d&255;s.f=(v&128)|(b&40)|(v===0?64:0)|((a^b^d)&16)|(((a^b)&(a^v)&128)?4:0)|2|(d<0?1:0);};
  switch(s.pc) {
    case 0x4c40: call(0x485b,0x4c43); break;
    case 0x4c43: {
      s.f=logic(s.a);
      if(s.a) { s.pc=0x4c57; break; }
      const address=s.hl;
      s.hl=(s.hl+1)&65535;s.a=read(s.hl);s.hl=(s.hl+1)&65535;s.a|=read(s.hl);s.f=logic(s.a);s.de=(s.de&0xff00)|4;
      const header=readDataLineHeader(memory,address);
      if(header.ended) { s.pc=0x406f;break; }
      s.hl=header.textAddress;s.de=header.lineNumber;write(0xf6a3,s.de);write(0xf6a4,s.de>>>8);s.pc=0x4c57;break;
    }
    case 0x4c57: call(0x0010,0x4c58); break;
    case 0x4c58: cp(0x84);s.pc=(s.f&0x40)?0x4bd1:0x4c40;break;
    default:throw new RangeError('Unsupported BASIC READ scan entry');
  }
  return s;
}
