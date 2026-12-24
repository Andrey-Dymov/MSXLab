/* stringfn.c entry points for the BASIC-M6502 C port (MIT).
 * ctx contains MEM, B.FACSTR/FAC/VALTYP/FRESPC, A and DSCTMP;
 * services GETSPA and PUTNEW use the same context and FCERR throws.
 * VAL and STR use c-number.mjs, whose C library edge cases remain unverified.
 */
import { strtod, formatGeneral } from './c-number.mjs';
export function createStringFunctions(ctx) {
  const { B, MEM } = ctx;
  const facString = () => {
    const descriptor = B.FACSTR & 0xffff;
    const length = MEM[descriptor];
    const address = MEM[(descriptor + 1) & 0xffff] | (MEM[(descriptor + 2) & 0xffff] << 8);
    if (address + length > MEM.length) throw new RangeError('C string source is outside memory');
    return MEM.slice(address, address + length);
  };
  const setFacString = data => {
    if (data.length) {
      ctx.A = data.length;
      ctx.services.GETSPA();
      if (B.FRESPC + data.length > MEM.length) throw new RangeError('C string target is outside memory');
      MEM.set(data, B.FRESPC);
    } else B.FRESPC = 0;
    ctx.DSCTMP[0] = data.length;
    ctx.DSCTMP[1] = B.FRESPC & 0xff;
    ctx.DSCTMP[2] = (B.FRESPC >>> 8) & 0xff;
    ctx.services.PUTNEW();
  };
  return {
    LEN() { const s = facString(); B.VALTYP = 0; B.FAC = s.length; },
    ASC() { const s = facString(); if (!s.length) ctx.services.FCERR(); B.VALTYP = 0; B.FAC = s[0]; },
    VAL() {
      const s = facString();
      const nul = s.indexOf(0);
      const text = String.fromCharCode(...s.slice(0, nul < 0 ? s.length : nul));
      B.VALTYP = 0;
      B.FAC = strtod(text).value;
    },
    STR() {
      const text = `${B.FAC >= 0 ? ' ' : ''}${formatGeneral(B.FAC)}`;
      setFacString(Uint8Array.from(text, c => c.charCodeAt(0)));
    },
    CHR() {
      if (!Number.isFinite(B.FAC) || B.FAC < 0 || B.FAC > 255) ctx.services.FCERR();
      setFacString(Uint8Array.of(Math.trunc(B.FAC)));
    },
    // As in the C port, the expression parser handles these argument lists.
    LEFT() {}, RIGHT() {}, MID() {},
  };
}
