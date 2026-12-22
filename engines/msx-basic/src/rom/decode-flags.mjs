// BASIC 1.0 entries $52FB (DATA) and $5305 (REM), shared tail $5300.
const DORES = 0xf664;

function setFlag(memory, mask) {
  memory.write(DORES, memory.read(DORES) | mask);
  return { a: 0, f: 0x44 };
}

export function setDataFlag(memory) {
  return setFlag(memory, 0x02);
}

export function setRemFlag(memory) {
  return setFlag(memory, 0x04);
}
