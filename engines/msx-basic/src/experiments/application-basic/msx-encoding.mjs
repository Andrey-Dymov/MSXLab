// The application interpreter uses KOI8-R for its Russian text environment.
const decoder = new TextDecoder('koi8-r');
const chars = Array.from({length: 256}, (_, byte) => byte < 128 ? String.fromCharCode(byte) : decoder.decode(Uint8Array.of(byte)));
const codes = new Map(chars.map((char, byte) => [char, byte]));

export function decodeMsxByte(byte) { return chars[byte & 255]; }
export function decodeMsxText(bytes) { return Array.from(bytes, decodeMsxByte).join(''); }
export function encodeMsxText(text) {
  return Uint8Array.from(Array.from(String(text), char => {
    const code = codes.get(char);
    if (code === undefined) throw new Error(`Символ «${char}» отсутствует в кодировке MSX`);
    return code;
  }));
}
