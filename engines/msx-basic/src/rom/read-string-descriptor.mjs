// BASIC $2EE1–$2EE7: semantic view of a three-byte string descriptor.
// Address arithmetic wraps at 16 bits, as on the original machine.
export function readBasicStringDescriptor(memory, descriptorAddress) {
  if (!Number.isInteger(descriptorAddress) || descriptorAddress < 0 || descriptorAddress > 0xffff)
    throw new RangeError('descriptorAddress out of range');
  const length = memory.read(descriptorAddress);
  const low = memory.read((descriptorAddress + 1) & 0xffff);
  const high = memory.read((descriptorAddress + 2) & 0xffff);
  return { length, address: (high << 8) | low, nextAddress: (descriptorAddress + 3) & 0xffff };
}

// Register adapter: preserve the complete ROM entry/return contract.
export function readStringDescriptor(memory, registers) {
  const s={...registers};
  for(const [name,max] of [['sp',65535],['hl',65535],['de',65535],['bc',65535]])if(!Number.isInteger(s[name])||s[name]<0||s[name]>max)throw new RangeError(`${name} out of range`);
  const descriptor = readBasicStringDescriptor(memory, s.hl);
  s.de=(descriptor.length<<8)|(s.de&255);s.hl=descriptor.nextAddress;s.bc=descriptor.address;
  s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;return s;
}
