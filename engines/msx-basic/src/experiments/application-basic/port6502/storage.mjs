// Storage primitives ported from the hosted BASIC-M6502 C port, storage.c.
// This models that port's Apple configuration, not the MSX ROM.
import { byte, word, low, high, STKEND, TEMPST, NUMLEV, NUMTMP, STRSIZ, FORSIZ, SIMPLESIZ } from './state.mjs';

export function createStorage(s) {
  const { MEM, B } = s;
  const fail = code => { s.X = code; if (s.services.ERROR) s.services.ERROR(code); throw new Error(`BASIC error ${code}`); };
  const omerr = () => fail(12);
  const setHigh = (name, value) => { B[name] = (B[name] & 0xff) | (byte(value) << 8); };
  const setLow = (name, value) => { B[name] = (B[name] & 0xff00) | byte(value); };

  function FNDFOR() {
    s.X = byte(s.SP + 4);
    for (;;) {
      s.A = MEM[word(257 + s.X)];
      if (s.A !== 129) return;
      if (high(B.FORPNT) === 0) B.FORPNT = MEM[word(258 + s.X)] | (MEM[word(259 + s.X)] << 8);
      if (high(B.FORPNT) === MEM[word(259 + s.X)] && low(B.FORPNT) === MEM[word(258 + s.X)]) return;
      s.X = byte(s.X + FORSIZ);
      if (s.X === 0) return;
    }
  }
  function BLTUC() {
    const diff = word(B.HIGHTR - B.LOWTR);
    B.INDEX1 = low(diff);
    let y = low(diff), x = byte(high(diff) + 1);
    if (y !== 0) {
      let t = low(B.HIGHTR) - low(B.INDEX1);
      setLow('HIGHTR', t);
      if (t < 0) setHigh('HIGHTR', high(B.HIGHTR) - 1);
      t = low(B.HIGHDS) - low(B.INDEX1);
      if (t < 0) setHigh('HIGHDS', high(B.HIGHDS) - 1);
      setLow('HIGHDS', t);
      MEM[word(B.HIGHDS + y)] = MEM[word(B.HIGHTR + y)];
      y = byte(y - 1);
      while (y !== 0) { MEM[word(B.HIGHDS + y)] = MEM[word(B.HIGHTR + y)]; y = byte(y - 1); }
      MEM[word(B.HIGHDS)] = MEM[word(B.HIGHTR)];
    }
    for (;;) {
      setHigh('HIGHTR', high(B.HIGHTR) - 1);
      setHigh('HIGHDS', high(B.HIGHDS) - 1);
      x = byte(x - 1);
      if (x === 0) return;
      do { y = byte(y - 1); MEM[word(B.HIGHDS + y)] = MEM[word(B.HIGHTR + y)]; } while (y !== 0);
    }
  }
  function BLTU() { REASON(); B.STREND = s.A | (s.Y << 8); BLTUC(); }
  function GETSTK() {
    const need = ((s.A << 1) & 255) + (2 * NUMLEV + 3 + 13) + ((s.A & 128) ? 1 : 0);
    if (need > 255 || s.SP < need) omerr();
  }
  function REASON() {
    const fits = () => {
      const ceiling=s.services.IS_MSX && Number.isInteger(s.msxStringCapacity) ? Math.min(B.FRETOP,B.MEMSIZ-s.msxStringCapacity) : B.FRETOP;
      return (s.A | (s.Y<<8)) < ceiling;
    };
    if (fits()) return;
    const save = [B.HIGHDS, B.HIGHTR, B.LOWDS, B.LOWTR, s.A, s.Y];
    GARBA2();
    [B.HIGHDS, B.HIGHTR, B.LOWDS, B.LOWTR, s.A, s.Y] = save;
    if (!fits()) omerr();
  }
  function GETSPA() {
    B.DORES >>= 1;
    for (;;) {
      const count = s.A, next = word(B.FRETOP - count);
      const budgetOverflow=s.services.IS_MSX && Number.isInteger(s.msxStringCapacity) && B.MEMSIZ-next>s.msxStringCapacity;
      if (!budgetOverflow && next >= B.STREND) { B.FRETOP = B.FRESPC = next; s.X = low(next); s.Y = high(next); s.A = count; return; }
      s.X = 12;
      if (B.DORES & 128) {
        if(budgetOverflow)s.msxNextErrorDetail={kind:'out_of_string_space'};
        fail(budgetOverflow?26:12);
      }
      GARBA2(); B.DORES = 128; s.A = count;
    }
  }
  function PUTNEW() {
    s.X = low(B.TEMPPT);
    if (s.X >= byte(TEMPST + STRSIZ * NUMTMP)) fail(30);
    MEM.set(s.DSCTMP, s.X);
    s.Y = 0; B.FACSTR = s.X; B.FACOV = 0;
    s.Y = B.VALTYP = 255; B.LASTPT = s.X; s.X = byte(s.X + STRSIZ); B.TEMPPT = s.X;
  }
  function GARBA2() {
    const descriptors = [];
    if (B.TEMPPT < TEMPST || B.TEMPPT > TEMPST + NUMTMP * STRSIZ || (B.TEMPPT - TEMPST) % STRSIZ) omerr();
    for (let p = TEMPST; p < B.TEMPPT; p += STRSIZ) descriptors.push(p);
    const simpleBytes = word(B.ARYTAB - B.VARTAB);
    if (B.ARYTAB < B.VARTAB || simpleBytes % SIMPLESIZ) omerr();
    for (let p = B.VARTAB; p < B.ARYTAB; p += SIMPLESIZ) if (!(MEM[p] & 128) && (MEM[word(p + 1)] & 128)) descriptors.push(word(p + 2));
    for (let p = B.ARYTAB; p < B.STREND;) {
      const size = s.rd16(word(p + 2));
      if (size < 5 || size > word(B.STREND - p)) omerr();
      if (!(MEM[p] & 128) && (MEM[word(p + 1)] & 128)) {
        const end = word(p + size);
        for (let d = word(p + 5 + 2 * MEM[word(p + 4)]); word(d + STRSIZ) <= end; d = word(d + STRSIZ)) {
          if (descriptors.length === 22000) omerr();
          descriptors.push(d);
        }
      }
      p = word(p + size);
    }
    descriptors.sort((a, b) => s.rd16(word(b + 1)) - s.rd16(word(a + 1)));
    let top = B.MEMSIZ;
    for (const descriptor of descriptors) {
      const length = MEM[descriptor]; if (!length) continue;
      const source = s.rd16(word(descriptor + 1)); top = word(top - length);
      // memmove copies the original bytes, including overlap.
      const value = Uint8Array.from({ length }, (_, i) => MEM[word(source + i)]);
      for (let i = 0; i < length; i++) MEM[word(top + i)] = value[i];
      s.wr16(word(descriptor + 1), top);
    }
    B.FRETOP = top;
  }
  function MOVDO() {
    s.Y = s.A;
    while (s.Y !== 0) { s.Y = byte(s.Y - 1); MEM[word(B.FRESPC + s.Y)] = MEM[word(B.INDEX1 + s.Y)]; }
    B.FRESPC = word(B.FRESPC + s.A);
  }
  function MOVSTR() { B.INDEX1 = s.X | (s.Y << 8); MOVDO(); }
  function MOVINS() { s.Y = 0; s.A = MEM[word(s.STRNG1)]; s.X = MEM[word(s.STRNG1 + 1)]; s.Y = MEM[word(s.STRNG1 + 2)]; MOVSTR(); }
  function FRETMS() {
    if (s.Y !== high(B.LASTPT) || s.A !== low(B.LASTPT)) { s.Z = false; return; }
    B.TEMPPT = s.A; B.LASTPT = word(s.A - STRSIZ); s.Y = 0; s.Z = true;
  }
  function FRETMP() {
    B.INDEX1 = s.A | (s.Y << 8); FRETMS(); const wasLast = s.Z;
    s.Y = 0; s.A = MEM[word(B.INDEX1)]; s.X = MEM[word(B.INDEX1 + 1)]; s.Y = MEM[word(B.INDEX1 + 2)];
    if (wasLast && s.Y === high(B.FRETOP) && s.X === low(B.FRETOP)) B.FRETOP = word(B.FRETOP + s.A);
    B.INDEX1 = s.X | (s.Y << 8);
  }
  function FREFAC() { s.A = low(B.FACSTR); s.Y = high(B.FACSTR); FRETMP(); }
  function FRESTR() { FREFAC(); }
  function FNDLIN() {
    let ptr = B.TXTTAB;
    for (;;) {
      B.LOWTR = ptr; const link = s.rd16(ptr);
      if (link === 0) { s.C = false; return; }
      const line = s.rd16(word(ptr + 2));
      if (B.LINNUM <= line) { s.C = B.LINNUM === line; return; }
      ptr = link;
    }
  }
  function LNKPRG() {
    B.INDEX1 = B.TXTTAB;
    const advance = n => s.services.IS_MSX ? n + 1 : byte(n + 1);
    for (;;) {
      s.Y = 1; if (MEM[word(B.INDEX1 + 1)] === 0) return;
      s.Y = 4;
      do { s.Y = advance(s.Y); } while (MEM[word(B.INDEX1 + s.Y)] !== 0);
      s.Y = advance(s.Y); const next = word(B.INDEX1 + s.Y); s.wr16(B.INDEX1, next); B.INDEX1 = next;
    }
  }
  function STXTPT() { B.TXTPTR = word(B.TXTTAB - 1); }
  function STKINI() { B.TEMPPT = TEMPST; s.SP = byte(STKEND - 256); B.OLDTXT &= 255; B.SUBFLG = 0; }
  function CLEARC() {
    if (typeof s.services.io_close_all !== 'function' || typeof s.services.def_clear !== 'function') throw new Error('CLEARC requires io_close_all and def_clear services');
    // MSX BASIC interpreter initialization (C62A7) restores DEFTBL to
    // double precision on RUN, NEW, CLEAR and program-line edits.
    if (s.services.IS_MSX) {s.msxDefaultInteger?.fill(0);s.msxDefaultString?.fill(0);}
    B.FRETOP = B.MEMSIZ; s.services.io_close_all(); B.ARYTAB = B.STREND = B.VARTAB; B.DATPTR = word(B.TXTTAB - 1); s.services.def_clear(); STKINI();
  }
  function RUNC() { STXTPT(); s.A = 0; s.Z = true; CLEARC(); }
  return { FNDFOR, BLTUC, BLTU, GETSTK, REASON, GETSPA, PUTNEW, GARBA2, MOVINS, MOVSTR, MOVDO, FRESTR, FREFAC, FRETMP, FRETMS, FNDLIN, LNKPRG, STXTPT, STKINI, CLEARC, RUNC };
}
