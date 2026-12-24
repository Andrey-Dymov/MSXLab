// Read-only decimal representation of an MSX BASIC 0x1F payload. Never use
// JavaScript Number: fourteen BCD digits and the exponent remain exact. This
// does not implement MSX double arithmetic or make a program executable.
export function formatMsxDoubleForDisplay(payload) {
  if(!(payload instanceof Uint8Array)||payload.length!==8)throw new TypeError('Expected eight bytes for MSX double');
  let digits='';
  for(let i=1;i<8;i++) {
    const hi=payload[i]>>>4,lo=payload[i]&15;
    if(hi>9||lo>9)throw new Error('Invalid BCD mantissa');
    digits+=String(hi)+String(lo);
  }
  if(payload[0]===0 && /^0+$/.test(digits))return '0#';
  const exp=payload[0]&0x7f;
  if(exp===0 || digits[0]==='0')throw new Error('Unconfirmed MSX double encoding');
  const point=exp-64; // bias 65, with the point after the first digit
  let value;
  if(point<=0)value='.'+'0'.repeat(-point)+digits;
  else if(point>=digits.length)value=digits+'0'.repeat(point-digits.length);
  else value=digits.slice(0,point)+'.'+digits.slice(point);
  if(value.includes('.'))value=value.replace(/0+$/,'').replace(/\.$/,'');
  return (payload[0]&0x80?'-':'')+value+'#';
}
