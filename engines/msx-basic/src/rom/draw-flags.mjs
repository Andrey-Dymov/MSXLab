// BASIC DRAW entries $5E42 (N) and $5E46 (B), shared tail $5E48.
const DRWFLG = 0xfcbb;

function setDrawFlag(memory, mask) {
  const a = memory.read(DRWFLG) | mask;
  memory.write(DRWFLG, a);
  let bits = a;
  let oddParity = 0;
  while (bits) {
    oddParity ^= bits & 1;
    bits >>>= 1;
  }
  const f = (a & 0xa8) | (a === 0 ? 0x40 : 0) | (oddParity ? 0 : 0x04);
  return { a, f, hl: DRWFLG };
}

export function setDrawNoUpdate(memory) {
  return setDrawFlag(memory, 0x40);
}

export function setDrawBlank(memory) {
  return setDrawFlag(memory, 0x80);
}
