// Explicit fragments only: this is not a BASIC lexer or a complete SAVE writer.
// Token values follow the project's MSX BASIC 1 tokenized-line decoder.
import {encodeMsxText} from './msx-encoding.mjs';

const primary = new Map([
  ['END', 0x81],
  ['FOR', 0x82],
  ['NEXT', 0x83],
  ['DATA', 0x84],
  ['INPUT', 0x85],
  ['DIM', 0x86],
  ['READ', 0x87],
  ['LET', 0x88],
  ['GOTO', 0x89],
  ['RUN', 0x8a],
  ['IF', 0x8b],
  ['RESTORE', 0x8c],
  ['GOSUB', 0x8d],
  ['RETURN', 0x8e],
  ['REM', 0x8f],
  ['STOP', 0x90],
  ['PRINT', 0x91],
  ['CLEAR', 0x92],
  ['LIST', 0x93],
  ['NEW', 0x94],
  ['ON', 0x95],
  ['WAIT', 0x96],
  ['DEF', 0x97],
  ['POKE', 0x98],
  ['CONT', 0x99],
  ['CSAVE', 0x9a],
  ['CLOAD', 0x9b],
  ['OUT', 0x9c],
  ['LPRINT', 0x9d],
  ['LLIST', 0x9e],
  ['CLS', 0x9f],
  ['WIDTH', 0xa0],
  ['ELSE', 0xa1],
  ['TRON', 0xa2],
  ['TROFF', 0xa3],
  ['SWAP', 0xa4],
  ['ERASE', 0xa5],
  ['ERROR', 0xa6],
  ['RESUME', 0xa7],
  ['DELETE', 0xa8],
  ['AUTO', 0xa9],
  ['RENUM', 0xaa],
  ['DEFSTR', 0xab],
  ['DEFINT', 0xac],
  ['DEFSNG', 0xad],
  ['DEFDBL', 0xae],
  ['LINE', 0xaf],
  ['OPEN', 0xb0],
  ['FIELD', 0xb1],
  ['GET', 0xb2],
  ['PUT', 0xb3],
  ['CLOSE', 0xb4],
  ['LOAD', 0xb5],
  ['MERGE', 0xb6],
  ['FILES', 0xb7],
  ['LSET', 0xb8],
  ['RSET', 0xb9],
  ['SAVE', 0xba],
  ['LFILES', 0xbb],
  ['CIRCLE', 0xbc],
  ['COLOR', 0xbd],
  ['DRAW', 0xbe],
  ['PAINT', 0xbf],
  ['BEEP', 0xc0],
  ['PLAY', 0xc1],
  ['PSET', 0xc2],
  ['PRESET', 0xc3],
  ['SOUND', 0xc4],
  ['SCREEN', 0xc5],
  ['VPOKE', 0xc6],
  ['SPRITE', 0xc7],
  ['VDP', 0xc8],
  ['BASE', 0xc9],
  ['CALL', 0xca],
  ['TIME', 0xcb],
  ['KEY', 0xcc],
  ['MAX', 0xcd],
  ['MOTOR', 0xce],
  ['BLOAD', 0xcf],
  ['BSAVE', 0xd0],
  ['DSKO$', 0xd1],
  ['SET', 0xd2],
  ['NAME', 0xd3],
  ['KILL', 0xd4],
  ['IPL', 0xd5],
  ['COPY', 0xd6],
  ['CMD', 0xd7],
  ['LOCATE', 0xd8],
  ['TO', 0xd9],
  ['THEN', 0xda],
  ['TAB(', 0xdb],
  ['STEP', 0xdc],
  ['USR', 0xdd],
  ['FN', 0xde],
  ['SPC(', 0xdf],
  ['NOT', 0xe0],
  ['ERL', 0xe1],
  ['ERR', 0xe2],
  ['STRING$', 0xe3],
  ['USING', 0xe4],
  ['INSTR', 0xe5],
  ['VARPTR', 0xe7],
  ['CSRLIN', 0xe8],
  ['ATTR$', 0xe9],
  ['DSKI$', 0xea],
  ['OFF', 0xeb],
  ['INKEY$', 0xec],
  ['POINT', 0xed],
  ['>', 0xee],
  ['=', 0xef],
  ['<', 0xf0],
  ['+', 0xf1],
  ['-', 0xf2],
  ['*', 0xf3],
  ['/', 0xf4],
  ['^', 0xf5],
  ['AND', 0xf6],
  ['OR', 0xf7],
  ['XOR', 0xf8],
  ['EQV', 0xf9],
  ['IMP', 0xfa],
  ['MOD', 0xfb],
  ['\\', 0xfc]
]);
const extended = new Map([
  ['LEFT$', 0x81],
  ['RIGHT$', 0x82],
  ['MID$', 0x83],
  ['SGN', 0x84],
  ['INT', 0x85],
  ['ABS', 0x86],
  ['SQR', 0x87],
  ['RND', 0x88],
  ['SIN', 0x89],
  ['LOG', 0x8a],
  ['EXP', 0x8b],
  ['COS', 0x8c],
  ['TAN', 0x8d],
  ['ATN', 0x8e],
  ['FRE', 0x8f],
  ['INP', 0x90],
  ['POS', 0x91],
  ['LEN', 0x92],
  ['STR$', 0x93],
  ['VAL', 0x94],
  ['ASC', 0x95],
  ['CHR$', 0x96],
  ['PEEK', 0x97],
  ['VPEEK', 0x98],
  ['SPACE$', 0x99],
  ['OCT$', 0x9a],
  ['HEX$', 0x9b],
  ['LPOS', 0x9c],
  ['BIN$', 0x9d],
  ['CINT', 0x9e],
  ['CSNG', 0x9f],
  ['CDBL', 0xa0],
  ['FIX', 0xa1],
  ['STICK', 0xa2],
  ['STRIG', 0xa3],
  ['PDL', 0xa4],
  ['PAD', 0xa5],
  ['DSKF', 0xa6],
  ['FPOS', 0xa7],
  ['CVI', 0xa8],
  ['CVS', 0xa9],
  ['CVD', 0xaa],
  ['EOF', 0xab],
  ['LOC', 0xac],
  ['LOF', 0xad],
  ['MKI$', 0xae],
  ['MKS$', 0xaf],
  ['MKD$', 0xb0]
]);

export function encodeMsxKeyword(name) {
  if (typeof name !== 'string') throw new TypeError('Expected keyword string');
  if (primary.has(name)) return Uint8Array.of(primary.get(name));
  if (extended.has(name)) return Uint8Array.of(0xff, extended.get(name));
  throw new RangeError(`Unsupported MSX keyword: ${name}`);
}

export function encodeMsxQuotedString(value) {
  if (typeof value !== 'string') throw new TypeError('Expected string');
  const bytes = encodeMsxText(value);
  if (bytes.some(byte => byte === 34 || byte < 32 || byte === 127)) {
    throw new RangeError('Quoted literal cannot contain quotes or control characters');
  }
  return Uint8Array.of(34, ...bytes, 34);
}

// REM consumes the rest of the line; require callers to delimit the line.
export function encodeMsxRem(value) {
  if (typeof value !== 'string') throw new TypeError('Expected comment string');
  const bytes = encodeMsxText(value);
  if (bytes.some(byte => (byte < 32 && byte !== 9) || byte === 127)) {
    throw new RangeError('Comment cannot contain line breaks or control characters');
  }
  // The decoder interprets REM followed by $e6 as the apostrophe shorthand.
  if (bytes[0] === 0xe6) throw new RangeError('Ambiguous leading REM byte');
  return Uint8Array.of(0x8f, ...bytes);
}

// The supplied text is DATA payload, not a parsed list of BASIC values.
export function encodeMsxData(value) {
  if (typeof value !== 'string') throw new TypeError('Expected DATA string');
  const bytes = encodeMsxText(value);
  let quoted = false;
  for (const byte of bytes) {
    if ((byte < 32 && byte !== 9) || byte === 127) throw new RangeError('Invalid DATA control character');
    if (byte === 34) quoted = !quoted;
    if (byte === 58 && !quoted) throw new RangeError('Unquoted colon ends DATA');
  }
  if (quoted) throw new RangeError('Unterminated DATA quote');
  return Uint8Array.of(0x84, ...bytes);
}
