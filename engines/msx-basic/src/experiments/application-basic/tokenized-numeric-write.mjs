// Bounded MSX BASIC numeric token fragments. This does not parse source text
// or choose whether a number is a line reference; callers must supply that
// context explicitly. Signed/floating-point literals are intentionally absent.
function boundedInteger(value,max) {
  if(!Number.isInteger(value)||value<0||value>max)throw new RangeError('Unsupported MSX numeric literal');
  return value;
}
const word=value=>[value&255,(value>>>8)&255];

export function encodeMsxUnsignedInteger(value) {
  const n=boundedInteger(value,32767);
  if(n<=9)return Uint8Array.of(0x11+n);
  if(n<=255)return Uint8Array.of(0x0f,n);
  return Uint8Array.of(0x1c,...word(n));
}

export function encodeMsxLineNumber(value) {
  const n=boundedInteger(value,65529);
  return Uint8Array.of(0x0e,...word(n));
}

export function encodeMsxRadixInteger(value,radix) {
  const n=boundedInteger(value,65535);
  if(radix!==8 && radix!==16)throw new RangeError('Only MSX octal and hexadecimal tokens are supported');
  return Uint8Array.of(radix===8?0x0b:0x0c,...word(n));
}
