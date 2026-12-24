// MSX strings are byte sequences. Numeric coercion and BASIC error mapping belong
// to the caller; these helpers accept already converted integer arguments.
export class MsxIllegalFunctionCall extends RangeError {
  constructor() {
    super('Illegal function call');
    this.name = 'MsxIllegalFunctionCall';
  }
}

function byte(value, minimum = 0) {
  if (!Number.isInteger(value) || value < minimum || value > 255) {
    throw new MsxIllegalFunctionCall();
  }
  return value;
}

function bytes(value) {
  if (!(value instanceof Uint8Array)) throw new TypeError('Expected a byte string');
  if (value.length > 255) throw new RangeError('MSX string exceeds 255 bytes');
  return value;
}

// SPACE$(length)
export function msxSpace(length) {
  return new Uint8Array(byte(length)).fill(0x20);
}

// STRING$(length, character): the string form uses its first byte.
export function msxString(length, character) {
  const size = byte(length);
  let value;
  if (character instanceof Uint8Array) {
    bytes(character);
    if (!character.length) throw new MsxIllegalFunctionCall();
    value = character[0];
  } else {
    value = byte(character);
  }
  return new Uint8Array(size).fill(value);
}

// INSTR([start,] source, search); positions are one-based.
export function msxInstr(source, search, start = 1) {
  bytes(source);
  bytes(search);
  const position = byte(start, 1);
  if (position > source.length) return 0;
  if (!search.length) return position;
  outer: for (let i = position - 1; i + search.length <= source.length; i++) {
    for (let j = 0; j < search.length; j++) {
      if (source[i + j] !== search[j]) continue outer;
    }
    return i + 1;
  }
  return 0;
}
