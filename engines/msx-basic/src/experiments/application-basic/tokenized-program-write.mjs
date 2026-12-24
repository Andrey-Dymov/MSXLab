// Explicit typed fragments only: this is not a BASIC source-text lexer.
import {encodeMsxKeyword, encodeMsxQuotedString, encodeMsxRem, encodeMsxData} from './tokenized-text-write.mjs';
import {encodeMsxUnsignedInteger, encodeMsxLineNumber, encodeMsxRadixInteger} from './tokenized-numeric-write.mjs';
import {assembleMsxTokenizedLine, encodeMsxSyntax} from './tokenized-line-write.mjs';
import {writeTokenizedContainer} from './tokenized-container-write.mjs';

const encoders = {
  keyword: part => encodeMsxKeyword(part.value),
  comparison: part => {
    if (!['<=','>=','<>'].includes(part.value)) throw new RangeError('Unsupported compound comparison');
    return Uint8Array.from([...encodeMsxKeyword(part.value[0]), ...encodeMsxKeyword(part.value[1])]);
  },
  string: part => encodeMsxQuotedString(part.value),
  syntax: part => encodeMsxSyntax(part.value),
  integer: part => encodeMsxUnsignedInteger(part.value),
  line: part => encodeMsxLineNumber(part.value),
  radix: part => encodeMsxRadixInteger(part.value, part.radix),
  rem: part => encodeMsxRem(part.value),
  data: part => encodeMsxData(part.value),
};

export function writeExplicitMsxProgram(lines, options) {
  if (!Array.isArray(lines)) throw new TypeError('Expected program lines');
  const encoded = lines.map(entry => {
    if (!entry || !Array.isArray(entry.parts)) throw new TypeError('Expected line parts');
    const body = assembleMsxTokenizedLine(entry.parts.map((part, index) => {
      if (!part || typeof part.kind !== 'string' || !Object.hasOwn(encoders, part.kind)) throw new TypeError('Unsupported fragment kind');
      if (part.kind === 'rem' && index !== entry.parts.length - 1) throw new RangeError('REM consumes the rest of the line');
      if (part.kind === 'data' && index !== entry.parts.length - 1) {
        const next = entry.parts[index + 1];
        if (next?.kind !== 'syntax' || typeof next.value !== 'string' || !next.value.startsWith(':')) throw new RangeError('DATA needs a colon before the next fragment');
      }
      return encoders[part.kind](part);
    }));
    return {number: entry.number, body};
  });
  return writeTokenizedContainer(encoded, options);
}
