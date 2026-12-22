// BASIC entry $6439: XOR A; LD ($F7C4),A; RET (TROFF).
export function traceOff(memory) {
  memory.write(0xf7c4, 0);
  return { a: 0, f: 0x44 };
}
