// Numeric formatting for the MSX cases checked against the PAL ROM.
// Precision/rounding of the full MSX floating-point formats remains separate.
export function formatMsxNumber(value) {
  if (value === 0) return '0';
  const abs=Math.abs(value);
  if(abs<0.01 || abs>=1e14) {
    const [digits,rawExponent]=value.toExponential(13).split('e');
    const mantissa=digits.replace(/0+$/,'').replace(/\.$/,'');
    const exponent=Number(rawExponent);
    return `${mantissa}E${exponent<0?'-':'+'}${String(Math.abs(exponent)).padStart(2,'0')}`;
  }
  return value.toPrecision(14).replace(/(\.\d*?)0+$/,'$1').replace(/\.$/,'').replace(/^(-?)0\./,'$1.');
}
