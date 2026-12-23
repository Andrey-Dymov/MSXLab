// BASIC PAL ROM $555A–$5569. Install only this RENUM message; the caller owns
// the memory map and must install other BASIC/BIOS data separately.
const message = 'Undefined line \0';

export function readBasicRenumMessageByte(address) {
  if (!Number.isInteger(address) || address < 0 || address > 0xffff) throw new RangeError('Address must be 0–65535');
  const index = address - 0x555a;
  return index >= 0 && index < message.length ? message.charCodeAt(index) : undefined;
}

export function installBasicRenumMessage(memory) {
  if (typeof memory?.write !== 'function') throw new TypeError('Expected writable BASIC memory');
  for (let i = 0; i < message.length; i++) memory.write(0x555a + i, message.charCodeAt(i));
}
