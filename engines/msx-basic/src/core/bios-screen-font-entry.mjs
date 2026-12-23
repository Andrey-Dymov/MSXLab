// PAL BIOS INIT32 $0567 CALL $071E; $071E CALL H.INIP $FDC7.
// Stop before the hook: it is mutable RAM and must be executed by the host.
export function enterBiosScreenFontHook(memory, registers) {
  const s = { ...registers };
  if (s.pc !== 0x0567 && s.pc !== 0x071e) throw new RangeError('Expected INIT32 font call or font initializer');
  const push = value => {
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value >>> 8);
    s.sp = (s.sp - 1) & 0xffff; memory.write(s.sp, value & 255);
  };
  if (s.pc === 0x0567) push(0x056a);
  push(0x0721);
  s.pc = 0xfdc7;
  return s;
}
