// init.c from BASIC-M6502-CPORT. Calls into the same shared state and
// callbacks as the rest of the interpreter; I/O and memory checks are injected.
import {setDirectMode} from './direct-mode.mjs';
const BUF = 0x0200, TEMPST = 0x00d0, RAMLOC = 0x2a00, TEXT_TOP = 0xbfff;

export function createInitialization(state, { pushByte, crdo, reason, out, runc }) {
  function SCRTCH() {
    state.Y = 0;
    state.MEM[state.B.TXTTAB & 0xffff] = 0;
    state.Y = 1;
    state.MEM[(state.B.TXTTAB + 1) & 0xffff] = 0;
    state.B.VARTAB = (state.B.TXTTAB + 2) & 0xffff;
    runc();
  }
  function INIT() {
    for (const key of Object.keys(state.B)) state.B[key] = 0;
    setDirectMode(state);
    state.SP = 251;
    state.B.JMPER = 0;
    state.B.LINWID = 80;
    state.B.NCMWID = 56;
    state.B.FOUR6 = 3;
    state.B.BITS = 0;
    state.B.LASTPT = 0;
    pushByte(0);
    state.B.CNTWFL = 0;
    state.MEM[BUF - 3] = 1;
    state.MEM[BUF - 4] = 1;
    crdo();
    state.B.TEMPPT = TEMPST;
    state.B.TXTTAB = RAMLOC;
    state.B.MEMSIZ = TEXT_TOP;
    if(state.services?.IS_MSX){state.msxMaxBasicMemory=TEXT_TOP;state.msxStringCapacity=200;}
    state.B.FRETOP = TEXT_TOP;
    state.MEM[state.B.TXTTAB] = 0;
    state.B.TXTTAB++;
    state.A = state.B.TXTTAB & 0xff;
    state.Y = state.B.TXTTAB >>> 8;
    reason();
    out(String((state.B.MEMSIZ - state.B.TXTTAB) & 0xffff));
    out(' BYTES FREE');
    crdo();
    SCRTCH();
  }
  return { INIT, SCRTCH };
}
