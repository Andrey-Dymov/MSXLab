// BASIC PAL ROM $555A–$5569. Install only this RENUM message; the caller owns
// the memory map and must install other BASIC/BIOS data separately.
const message = 'Undefined line \0';

export function installBasicRenumMessage(memory) {
  if (typeof memory?.write !== 'function') throw new TypeError('Expected writable BASIC memory');
  for (let i = 0; i < message.length; i++) memory.write(0x555a + i, message.charCodeAt(i));
}
