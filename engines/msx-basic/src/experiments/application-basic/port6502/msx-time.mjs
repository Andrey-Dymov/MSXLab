// TIME shares the 16-bit JIFFY word with BASIC PEEK/POKE.
export function createMsxTime(memory) {
  if (!(memory instanceof Uint8Array) || memory.length<65536) throw new TypeError('Expected 64 KiB memory');
  const address=0xfc9e;
  return {
    read() { return memory[address] | (memory[address+1]<<8); },
    write(value) { const n=Math.trunc(value)&65535;memory[address]=n&255;memory[address+1]=n>>>8; },
    advance(frames=1) {if(!Number.isSafeInteger(frames)||frames<0)throw new RangeError('Invalid frame count');this.write(this.read()+frames);},
  };
}
