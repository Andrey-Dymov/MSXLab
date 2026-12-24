// In MSX BASIC the cursor is hidden while a program is busy unless the
// program explicitly enables it with LOCATE ,,1.
export function textCursorForDisplay({running, focused, visible, cursor}) {
  return running && focused && visible ? cursor : null;
}

// Render the text name table with the current VDP pattern generator.
// SCREEN 0 discards the two rightmost bits of each 8-pixel pattern.
export function rasterText({rows, columns, mode, readPattern, foreground, background, cursor}) {
  const cellWidth = mode === 1 ? 8 : 6;
  const width = columns * cellWidth, height = 24 * 8;
  const pixels = new Uint8ClampedArray(width * height * 4);
  for (let y = 0; y < 24; y++) {
    for (let x = 0; x < columns; x++) {
      const code = rows[y]?.[x] ?? 32;
      for (let row = 0; row < 8; row++) {
        const bits = readPattern(code, row) & 255;
        for (let col = 0; col < cellWidth; col++) {
          const color = (bits & (0x80 >> col)) ? foreground : background;
          const offset = ((y * 8 + row) * width + x * cellWidth + col) * 4;
          pixels[offset] = color[0]; pixels[offset + 1] = color[1]; pixels[offset + 2] = color[2]; pixels[offset + 3] = 255;
        }
      }
    }
  }
  // The host may request a cursor while accepting input; the cursor does not
  // alter the stored characters or their programmable patterns.
  if (cursor && cursor.x >= 0 && cursor.x < columns && cursor.y >= 0 && cursor.y < 24) {
    const row = cursor.y * 8 + 7;
    for (let col = 0; col < cellWidth; col++) {
      const offset = (row * width + cursor.x * cellWidth + col) * 4;
      pixels[offset] = foreground[0]; pixels[offset + 1] = foreground[1]; pixels[offset + 2] = foreground[2];
    }
  }
  return {width, height, pixels};
}
