// MSX1 PAL samples: +/-0.5 -> 0; +/-1.5 -> +/-1; overflow outside signed 16-bit range.
// A null return means the parser must raise BASIC Overflow, not a JS exception.
export function msxCint(value) {
  const n=Math.trunc(value);
  return Number.isFinite(n) && n>=-32768 && n<=32767 ? n : null;
}
