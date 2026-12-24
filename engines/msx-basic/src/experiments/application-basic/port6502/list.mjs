// LIST, translated from BASIC-M6502-CPORT/cport/list.c (Apple target).
// Copyright (c) Microsoft Corporation. Distributed under MIT license.
import {RESLST, TOKENS} from './tables.mjs';

// s = { MEM: Uint8Array(65536), B: { LOWTR, LINNUM }, A, C, Z }.
// Calls in host (LINGET, FNDLIN, CHRGOT, CHRGET, SNERR, ISCNTC, CRDO,
// out_uint, OUTDO, outs) share and may update s, just like the C globals.
export function LIST(s, host) {
  const {MEM, B} = s;
  if (!(MEM instanceof Uint8Array) || MEM.length !== 65536 || !B) throw new TypeError('Expected 64 KiB memory and BASIC state');
  const read16 = address => MEM[address & 0xffff] | (MEM[(address + 1) & 0xffff] << 8);
  const dot = () => s.services?.IS_MSX && s.A===46;
  const lineNumber = () => {
    if(!dot()) return host.LINGET();
    if(!Number.isInteger(s.msxLastExecutedLine)) return host.SNERR();
    B.LINNUM=s.msxLastExecutedLine;host.CHRGET();
  };
  if (s.C && !s.Z && s.A !== TOKENS.MINUTK && !dot()) return;
  lineNumber();
  host.FNDLIN();
  host.CHRGOT();
  let end;
  if (s.Z) end = B.LINNUM;
  else if (s.A === TOKENS.MINUTK) {
    host.CHRGET();
    lineNumber();
    if (!s.Z) host.SNERR();
    end = B.LINNUM;
  } else return;
  if (end === 0) end = 0xffff;
  for (;;) {
    const link = read16(B.LOWTR);
    if (!link) return;
    host.ISCNTC();
    host.CRDO();
    const lineno = MEM[(B.LOWTR + 2) & 0xffff] | (MEM[(B.LOWTR + 3) & 0xffff] << 8);
    if (lineno > end) return;
    host.out_uint(lineno);
    host.OUTDO(32);
    let y = 3;
    for (;;) {
      y = (y + 1) & 255;
      if (!y) return;
      const ch = MEM[(B.LOWTR + y) & 0xffff];
      if (!ch) { B.LOWTR = read16(B.LOWTR); break; }
      if (ch < 128) host.OUTDO(ch);
      else if ((s.services?.BASIC_WORDS ?? RESLST).some(entry => entry.token === ch)) host.outs((s.services?.BASIC_WORDS ?? RESLST).find(entry => entry.token === ch).word);
      else host.OUTDO(ch & 0x7f);
    }
  }
}
