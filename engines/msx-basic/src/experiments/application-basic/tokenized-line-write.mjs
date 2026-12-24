import {decodeMsxTokenizedLine} from './msx-tokenized-line.mjs';

// Explicit syntax fragment: callers decide its BASIC context. Quoted strings,
// comments, and numeric binary payloads use the dedicated encoders instead.
export function encodeMsxSyntax(text) {
  if (typeof text !== 'string') throw new TypeError('Expected syntax string');
  if (!/^[\x20-\x21\x23-\x7e]*$/.test(text)) throw new RangeError('Expected unquoted printable ASCII');
  return Uint8Array.from(text, char => char.charCodeAt(0));
}

// Assemble already-encoded fragments; never infer or rewrite source tokens.
// Decoder validation deliberately excludes unresolved pointers and doubles.
export function assembleMsxTokenizedLine(fragments) {
  if (!Array.isArray(fragments)) throw new TypeError('Expected fragment array');
  let length = 0;
  for (const fragment of fragments) {
    if (!(fragment instanceof Uint8Array)) throw new TypeError('Expected Uint8Array fragment');
    length += fragment.length;
    if (length > 65529) throw new RangeError('Line body too large');
  }
  const body = new Uint8Array(length);
  let offset = 0;
  for (const fragment of fragments) { body.set(fragment, offset); offset += fragment.length; }
  decodeMsxTokenizedLine(body);
  return body;
}
