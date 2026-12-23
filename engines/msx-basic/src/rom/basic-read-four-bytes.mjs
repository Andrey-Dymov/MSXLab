import { readStringDescriptor } from './read-string-descriptor.mjs';
// BASIC $2EDF–$2EE7: read four bytes at HL into E, D, C, B and return.
export function readBasicFourBytes(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['pc',65535],['sp',65535],['hl',65535],['bc',65535],['de',65535],['a',255],['f',255]])
    if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  if(s.pc!==0x2edf)throw new RangeError('Unsupported four-byte read entry');
  s.de=(s.de&0xff00)|memory.read(s.hl);s.hl=(s.hl+1)&65535;return readStringDescriptor(memory,s);
}
