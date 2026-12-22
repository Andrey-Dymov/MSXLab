// BASIC 1.0 entries $52FB (DATA) and $5305 (REM), shared tail $5300.
import { writeDataFlags } from './flag-tails.mjs';

const DORES = 0xf664;

function setFlag(memory, mask) {
  return writeDataFlags(memory, memory.read(DORES) | mask);
}

export function setDataFlag(memory) {
  return setFlag(memory, 0x02);
}

export function setRemFlag(memory) {
  return setFlag(memory, 0x04);
}
