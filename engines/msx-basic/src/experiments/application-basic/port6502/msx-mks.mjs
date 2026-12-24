// MSX single-precision packed decimal: sign/exponent and six BCD digits.
// JS input uses Number; decimal tie and underflow behavior require ROM checks.
export function msxMks(value) {
  if(!Number.isFinite(value)) throw new RangeError('MKS$: numeric overflow');
  if(value===0) return new Uint8Array(4);
  const [mantissa,exponentText]=Math.abs(value).toExponential(5).split('e');
  const exponent=Number(exponentText);
  if(exponent < -64) return new Uint8Array(4);
  if(exponent > 62) throw new RangeError('MKS$: numeric overflow');
  const digits=mantissa.replace('.','');
  const bcd=index=>((digits.charCodeAt(index)-48)<<4)|(digits.charCodeAt(index+1)-48);
  return Uint8Array.of((exponent+65)|(value<0?128:0),bcd(0),bcd(2),bcd(4));
}
