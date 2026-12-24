// Decode an MSX double packed-decimal value from eight bytes.
// Number is the current host representation, not MSX double arithmetic.
export function msxCvd(bytes) {
  if(!(bytes instanceof Uint8Array) || bytes.length!==8) throw new RangeError('CVD: expected eight bytes');
  let digits='';
  for(let i=1;i<8;i++) {
    const high=bytes[i]>>>4,low=bytes[i]&15;
    if(high>9||low>9) throw new Error('CVD: неподдерживаемый некорректный BCD');
    digits+=String(high)+String(low);
  }
  if(!/[1-9]/.test(digits)) return 0;
  if((bytes[0]&127)===0) throw new Error('CVD: неоднозначный нулевой показатель BCD');
  const magnitude=Number(`${digits[0]}.${digits.slice(1)}e${(bytes[0]&127)-65}`);
  return (bytes[0]&128)?-magnitude:magnitude;
}
