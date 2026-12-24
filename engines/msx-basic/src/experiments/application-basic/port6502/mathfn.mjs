/* JavaScript port of cport/mathfn.c (BASIC-M6502-CPORT, MIT).
 * All operations mutate ctx.B.FAC like the C source. The context provides
 * MEM (64 KiB), B (FAC, TRMPOS, FRETOP, STREND), X, and services
 * { FCERR(), ERROR(), GARBA2() }. Error services must not return normally.
 * RANDOM state is per port instance instead of a C process-global static.
 * This is the C port's native-double arithmetic, not MSX MBF arithmetic.
 */
export function createMathFunctions(ctx) {
  let rndState = 0x4d534254;
  let rndLast = 0;
  const B = ctx.B;
  const illegal = () => ctx.services.FCERR();
  const finiteResult = value => {
    if (!Number.isFinite(value)) { ctx.X = 10; ctx.services.ERROR(); }
    B.FAC = value;
  };
  return {
    msxResetRandom() { rndState=0x4d534254; rndLast=0; },
    SGN() { B.FAC = B.FAC < 0 ? -1 : B.FAC > 0 ? 1 : 0; },
    INTF() { B.FAC = Math.floor(B.FAC); },
    ABSF() { B.FAC = Math.abs(B.FAC); },
    USRPOK() { illegal(); },
    FRE() { ctx.services.GARBA2(); B.FAC = (B.FRETOP - B.STREND) & 0xffff; },
    POS() { B.FAC = B.TRMPOS; },
    SQR() { if (B.FAC < 0) illegal(); B.FAC = Math.sqrt(B.FAC); },
    RND() {
      // Out-of-range float-to-uint32 conversion is undefined in C. Match the
      // saturating result observed for the reference build on Apple Silicon.
      if (B.FAC < 0) rndState = ((Math.min(0xffffffff, Math.trunc(Math.abs(B.FAC) * 2147483647)) >>> 0) | 1) >>> 0;
      if (B.FAC !== 0 || rndLast === 0) {
        rndState = (Math.imul(rndState, 1664525) + 1013904223) >>> 0;
        rndLast = (rndState >>> 8) / 16777216;
      }
      B.FAC = rndLast;
    },
    LOGF() { if (B.FAC <= 0) illegal(); B.FAC = Math.log(B.FAC); },
    EXPF() {
      // Conservative bounds measured against MSX1 PAL; exact transition is
      // not yet known (145..145.5 and -147..-150 remain to be measured).
      if(ctx.services.IS_MSX && (B.FAC >= 145.5 || B.FAC <= -150)) { ctx.X=10; ctx.services.ERROR(); }
      finiteResult(Math.exp(B.FAC));
    },
    COS() { B.FAC = Math.cos(B.FAC); },
    SIN() { B.FAC = Math.sin(B.FAC); },
    TAN() { finiteResult(Math.tan(B.FAC)); },
    ATN() { B.FAC = Math.atan(B.FAC); },
    PEEK() {
      if (!Number.isFinite(B.FAC) || B.FAC < -32768 || B.FAC > 65535) illegal();
      B.FAC = ctx.MEM[Math.trunc(B.FAC) & 0xffff];
    },
  };
}
