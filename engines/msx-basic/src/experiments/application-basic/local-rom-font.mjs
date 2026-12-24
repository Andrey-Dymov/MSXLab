import {encodeMsxText} from './msx-encoding.mjs';

// The proprietary ROM-derived font is supplied locally, never bundled in Git.
// A missing or malformed local asset keeps the existing compatible font.
export async function loadLocalRomFont(fetchFile = globalThis.fetch) {
  if (typeof fetchFile !== 'function') return null;
  for (const [name,source] of [['msx1-yis503iir-charset.bin','yamaha'],['msx1-pal-charset.bin','pal']]) {
    try {
      const url = new URL(`../../../.local/reference/fonts/${name}`, import.meta.url);
      const response = await fetchFile(url);
      if (!response.ok) continue;
      const bytes = new Uint8Array(await response.arrayBuffer());
      if (bytes.length === 2048) return {bytes,source};
    } catch {
      // Fall back to the next local font, or to the bundled substitute.
    }
  }
  return null;
}

// MSX1 PAL uses a different upper character set. Keep the interpreter's
// KOI8-R Russian letters from the existing font until a matching ROM is used.
export function addCyrillicFallback(rom, fallback, source = 'pal') {
  if (!(rom instanceof Uint8Array) || rom.length !== 2048 ||
      !(fallback instanceof Uint8Array) || fallback.length !== 2048)
    throw new RangeError('Expected two 2048-byte character generators');
  const merged = rom.slice();
  // Yamaha YIS-503II R lacks Ё, ё and uppercase Ъ; its lowercase ъ exists.
  const letters = source === 'yamaha' ? 'ЁёЪ' :
    'АБВГДЕЁЖЗИЙКЛМНОПРСТУФХЦЧШЩЪЫЬЭЮЯабвгдеёжзийклмнопрстуфхцчшщъыьэюя';
  for (const code of encodeMsxText(letters)) {
    const offset = code * 8;
    merged.set(fallback.subarray(offset, offset + 8), offset);
  }
  return merged;
}
