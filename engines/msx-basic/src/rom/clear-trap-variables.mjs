// BASIC $636E: reset 26 three-byte trap records, function-key flags and counter.
export function clearTrapVariables(memory) {
  for (let address = 0xfc4c; address < 0xfc4c + 26 * 3; address++) memory.write(address, 0);
  for (let address = 0xfbce; address < 0xfbce + 10; address++) memory.write(address, 0);
  memory.write(0xfbd8, 0);
  // XOR A sets Z and parity; INC HL and DJNZ leave those flags untouched.
  return { a: 0, b: 0, hl: 0xfbd8, f: 0x44 };
}
