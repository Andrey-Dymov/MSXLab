// BASIC $6E6B–$6E91. The common BASIC error handler $406F is a separate procedure.
const errorCodes = new Map([
  [0x6e6b, 0x38], [0x6e6e, 0x36], [0x6e71, 0x39], [0x6e74, 0x35],
  [0x6e77, 0x3b], [0x6e7a, 0x32], [0x6e7d, 0x34], [0x6e80, 0x33],
  [0x6e83, 0x37], [0x6e86, 0x3a],
]);
export function dispatchFileError(memory, registers) {
  const state = { ...registers };
  const code = errorCodes.get(state.pc);
  if (code === undefined) throw new RangeError('Unsupported file error entry');
  if (!Number.isInteger(state.de) || state.de < 0 || state.de > 0xffff || !Number.isInteger(state.bc) || state.bc < 0 || state.bc > 0xffff) throw new RangeError('Invalid registers');
  state.de = (state.de & 0xff00) | code;
  // The byte $01 skips the following LD E instruction by decoding it as LD BC,nn.
  if (state.pc !== 0x6e86) state.bc = 0x3a1e;
  state.a = 0;
  state.f = 0x44;
  memory.write(0xf87c, 0);
  memory.write(0xfcae, 0);
  state.pc = 0x406f;
  return state;
}
