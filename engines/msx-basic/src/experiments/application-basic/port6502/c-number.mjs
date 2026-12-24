/* C strtod and %.9g helpers for the 6502 hosted C port.
 * C locale only; hexadecimal halfway cases and the host rounding mode are not
 * exhaustively compared with the native library. Result includes consumed
 * length so callers can retain the original end-pointer checks.
 */
export function strtod(text) {
  const match = /^[\t\n\v\f\r ]*[+-]?(?:inf(?:inity)?|nan(?:\([^)]*\))?|0x(?:[\da-f]+(?:\.[\da-f]*)?|\.[\da-f]+)(?:p[+-]?\d+)?|(?:\d+(?:\.\d*)?|\.\d+)(?:e[+-]?\d+)?)/i.exec(text);
  if (!match) return { value: 0, end: 0 };
  const word = match[0].trimStart(), sign = word[0] === '-' ? -1 : 1;
  const unsigned = word.replace(/^[+-]/, '');
  let value;
  if (/^inf/i.test(unsigned)) value = sign * Infinity;
  else if (/^nan/i.test(unsigned)) value = NaN;
  else if (/^0x/i.test(unsigned)) {
    const [digits, power = '0'] = unsigned.slice(2).split(/p/i);
    const [whole, fraction = ''] = digits.split('.');
    let n = 0;
    for (const digit of whole || '') n = n * 16 + parseInt(digit, 16);
    for (let i = 0; i < fraction.length; i++) n += parseInt(fraction[i], 16) * 16 ** (-i - 1);
    value = sign * n * 2 ** Number(power);
  } else value = Number(word);
  return { value, end: match[0].length };
}

export function formatGeneral(value) {
  // snprintf("%.9g", value == 0 ? 0.0 : value) in the C port.
  if (value === 0) return '0';
  if (Number.isNaN(value)) return 'nan';
  if (!Number.isFinite(value)) return value < 0 ? '-inf' : 'inf';
  const sign = value < 0 ? '-' : '';
  const magnitude = Math.abs(value);
  const bits = new DataView(new ArrayBuffer(8));
  bits.setFloat64(0, magnitude, false);
  const word = bits.getBigUint64(0, false);
  const biased = Number((word >> 52n) & 0x7ffn);
  const significand = (word & ((1n << 52n) - 1n)) | (biased ? (1n << 52n) : 0n);
  const exp2 = biased ? biased - 1023 - 52 : -1074;
  const numerator = exp2 >= 0 ? significand << BigInt(exp2) : significand;
  const denominator = exp2 >= 0 ? 1n : 1n << BigInt(-exp2);
  const pow10 = n => 10n ** BigInt(n);
  const comparePower = n => n >= 0
    ? numerator - denominator * pow10(n)
    : numerator * pow10(-n) - denominator;
  let exponent = Math.floor(Math.log10(magnitude));
  while (comparePower(exponent) < 0n) exponent--;
  while (comparePower(exponent + 1) >= 0n) exponent++;
  const shift = 8 - exponent;
  const scaledN = shift >= 0 ? numerator * pow10(shift) : numerator;
  const scaledD = shift >= 0 ? denominator : denominator * pow10(-shift);
  let rounded = scaledN / scaledD;
  const twiceRemainder = (scaledN % scaledD) * 2n;
  if (twiceRemainder > scaledD || (twiceRemainder === scaledD && (rounded & 1n))) rounded++;
  if (rounded >= 1000000000n) { rounded /= 10n; exponent++; }
  const digits = rounded.toString().padStart(9, '0');
  if (exponent < -4 || exponent >= 9) {
    const tail = digits.slice(1).replace(/0+$/, '');
    const number = digits[0] + (tail ? `.${tail}` : '');
    return `${sign}${number}e${exponent < 0 ? '-' : '+'}${String(Math.abs(exponent)).padStart(2, '0')}`;
  }
  const point = exponent + 1;
  let result = point <= 0 ? `0.${'0'.repeat(-point)}${digits}` : `${digits.slice(0, point)}.${digits.slice(point)}`;
  result = result.replace(/0+$/, '').replace(/\.$/, '');
  return sign + result;
}
