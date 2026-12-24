// Port of BASIC-M6502-CPORT cport/crunch.c (Apple configuration).
// Copyright (c) Microsoft Corporation. Distributed under MIT license.
import { RESLST, PRINTK, DATATK, REMTK } from './tables.mjs';
export const BUF = 0x0200;

// State: { MEM: Uint8Array(65536), B: {TXTPTR, DORES, ENDCHR}, Y }.
// Matches the C port's wraparound indices and in-place copy. maxSteps only
// prevents malformed unterminated inputs from hanging the host indefinitely.
export function CRUNCH(state, {maxSteps = 65536, words = RESLST, caseInsensitive = false} = {}) {
  const { MEM, B } = state;
  if (!(MEM instanceof Uint8Array) || MEM.length !== 65536 || !B) throw new TypeError('Expected 64 KiB memory and BASIC state');
  // The MSX logical input line is up to 255 bytes including its number.
  // The translated 6502 Y counter includes four header bytes and may exceed
  // 255 near that limit; retain its full value in the JS MSX adapter only.
  const wide = !!state.services?.IS_MSX;
  const advance = value => wide ? value + 1 : (value + 1) & 255;
  let sx = (B.TXTPTR - BUF) & 255, dy = 4, a = 0, mode = 'kloop', steps = 0;
  B.DORES = 4;
  for (;;) {
    if (++steps > maxSteps) throw new RangeError('CRUNCH input did not terminate');
    if (mode === 'str1') {
      a = MEM[(BUF + sx) & 65535];
      if (a !== 0 && a !== B.ENDCHR) {
        dy = advance(dy); MEM[(BUF - 5 + dy) & 65535] = a; sx = advance(sx);
        continue;
      }
    } else {
      a = MEM[(BUF + sx) & 65535];
      if (a !== 32) {
        B.ENDCHR = a;
        if (a === 34) {
          dy = advance(dy); MEM[(BUF - 5 + dy) & 65535] = a; sx = advance(sx);
          mode = 'str1'; continue;
        }
        if (!(B.DORES & 0x40)) {
          if (caseInsensitive && a === 39) {
            dy = advance(dy); MEM[(BUF - 5 + dy) & 65535] = 58; a = REMTK;
          } else if (a === 63) a = PRINTK;
          else if (!(a >= 48 && a < 60)) {
            for (const {word, token} of words) {
              let p = sx, qi = 0;
              while (qi < word.length && (caseInsensitive && MEM[(BUF + p) & 65535] >= 97 && MEM[(BUF + p) & 65535] <= 122 ? MEM[(BUF + p) & 65535] - 32 : MEM[(BUF + p) & 65535]) === word.charCodeAt(qi)) { p = advance(p); qi++; }
              if (qi === word.length) { a = token; sx = wide ? p - 1 : (p - 1) & 255; break; }
            }
          }
        }
      }
    }
    if (caseInsensitive && mode === 'kloop' && !(B.DORES & 0x40) && a >= 97 && a <= 122) a -= 32;
    sx = advance(sx); dy = advance(dy);
    MEM[(BUF - 5 + dy) & 65535] = a;
    if (a === 0) {
      MEM[(BUF - 3 + dy) & 65535] = 0;
      B.TXTPTR = BUF - 1; state.Y = dy; return;
    }
    if (a === 58) B.DORES = 0;
    else if (a === DATATK) B.DORES = (DATATK - 58) & 255;
    if (a === REMTK) { B.ENDCHR = 0; mode = 'str1'; }
    else mode = 'kloop';
  }
}
