// Decode an MSX single-precision packed-decimal value from four bytes.
export function msxCvs(bytes) {
  if(!(bytes instanceof Uint8Array) || bytes.length!==4) throw new RangeError('CVS: expected four bytes');
  const digits=[];
  for(let i=1;i<4;i++) {
    const high=bytes[i]>>>4,low=bytes[i]&15;
    if(high>9||low>9) throw new Error('CVS: неподдерживаемый некорректный BCD');
    digits.push(high,low);
  }
  if(digits.every(d=>d===0)) return 0;
  if((bytes[0]&127)===0) throw new Error('CVS: неоднозначный нулевой показатель BCD');
  // Parse the decimal value once, avoiding intermediate binary rounding.
  const magnitude=Number(`${digits[0]}.${digits.slice(1).join('')}e${(bytes[0]&127)-65}`);
  return (bytes[0]&128)?-magnitude:magnitude;
}
