// BASIC DRAW entries $5E42 (N) and $5E46 (B), shared tail $5E48.
import { orDrawFlags } from './flag-tails.mjs';

function setDrawFlag(memory, mask) {
  return orDrawFlags(memory, mask);
}

export function setDrawNoUpdate(memory) {
  return setDrawFlag(memory, 0x40);
}

export function setDrawBlank(memory) {
  return setDrawFlag(memory, 0x80);
}
