// BASIC $34D6–$34F6: format the E suffix of a decimal number.
// This semantic interface covers the normal two-digit exponent range.
export function formatBasicDecimalExponent(exponent) {
  if (!Number.isInteger(exponent) || exponent < -99 || exponent > 99)
    throw new RangeError('BASIC exponent must be an integer from -99 to 99');
  return `E${exponent < 0 ? '-' : '+'}${String(Math.abs(exponent)).padStart(2, '0')}`;
}

// The ROM also admits raw byte/sign combinations outside the semantic range.
// Keep those byte-exact in the register adapter instead of normalizing them.
function formatExponentByte(exponentByte, negative) {
  let value=negative?(-exponentByte)&255:exponentByte;
  let tens=0x2f, diff;
  do { tens=(tens+1)&255;diff=value-10;value=diff&255; } while(diff>=0);
  const sum=value+0x3a,units=sum&255;
  const flags=(units&0xa8)|(units===0?0x40:0)|((value^0x3a^sum)&0x10)|((~(value^0x3a)&(value^units)&0x80)?4:0)|(sum>255?1:0);
  return {sign:negative?0x2d:0x2b,tens,units,flags};
}

// Register adapter: flags select the sign even if A is not a normal exponent.
export function finishBasicFormatExponent(memory, registers) {
  const s={...registers};
  if(s.pc!==0x34d6)throw new RangeError('Expected exponent-format entry');
  const negative=Boolean(s.f&0x80), magnitude=negative?(-s.a)&255:s.a;
  const raw=formatExponentByte(s.a,negative);
  // Use the ordinary interface for normal exponents; preserve unusual raw
  // sign/byte combinations, including negative zero, in the ROM adapter.
  const text=magnitude<=99 && !(negative && magnitude===0)
    ? formatBasicDecimalExponent(negative?-magnitude:magnitude)
    : String.fromCharCode(0x45,raw.sign,raw.tens,raw.units);
  const {tens,units,flags}=raw;
  for(const byte of [...text].map(char=>char.charCodeAt(0)).concat(0)) {memory.write(s.hl,byte);s.hl=(s.hl+1)&65535;}
  // Original leaves DE at the terminator, not after it.
  s.de=(s.hl-1)&65535;s.hl=0xf7c6;s.a=units;s.f=flags;s.bc=(tens<<8)|(s.bc&255);
  s.pc=memory.read(s.sp)|(memory.read((s.sp+1)&65535)<<8);s.sp=(s.sp+2)&65535;
  return s;
}
