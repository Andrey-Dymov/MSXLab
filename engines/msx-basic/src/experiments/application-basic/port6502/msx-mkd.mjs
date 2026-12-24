// MSX double packed decimal: sign/exponent and fourteen BCD digits.
// Number-based conversion does not implement MSX double arithmetic; boundary
// rounding and underflow behavior require comparison with the ROM.
export function msxMkd(value) {
  if(!Number.isFinite(value)) throw new RangeError('MKD$: numeric overflow');
  if(value===0) return new Uint8Array(8);
  const [mantissa,exponentText]=Math.abs(value).toExponential(13).split('e');
  const exponent=Number(exponentText);
  if(exponent < -64) return new Uint8Array(8);
  if(exponent > 62) throw new RangeError('MKD$: numeric overflow');
  const digits=mantissa.replace('.',''), result=new Uint8Array(8);
  result[0]=(exponent+65)|(value<0?128:0);
  for(let i=0;i<7;i++) result[i+1]=((digits.charCodeAt(i*2)-48)<<4)|(digits.charCodeAt(i*2+1)-48);
  return result;
}
