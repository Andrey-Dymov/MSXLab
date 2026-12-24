// Host state for the 6502 C port. This is separate from the MSX ROM state.
export const BUF = 0x0200, BUFLEN = 240, STKEND = 507, TEMPST = 0xd0;
export const NUMLEV = 23, NUMTMP = 3, STRSIZ = 3, FORSIZ = 18, SIMPLESIZ = 10;
export const byte = value => value & 0xff;
export const word = value => value & 0xffff;
export const low = value => value & 0xff;
export const high = value => (value >>> 8) & 0xff;

export function createState(services = {}) {
  const names = `CHARAC ENDCHR COUNT DIMFLG VALTYP INTFLG DORES SUBFLG INPFLG TANSGN CNTWFL TRMPOS LINWID NCMWID CHANNL LINNUM LINPRE TEMPPT LASTPT INDEX1 INDEX2 RESHO RESMOH RESMO RESLO RESOV TXTTAB VARTAB ARYTAB STREND FRETOP FRESPC MEMSIZ CURLIN OLDLIN OLDTXT DATLIN DATPTR INPPTR VARNAM VARPNT FORPNT OPPTR OPMASK DEFPNT DSCPNT FOUR6 HIGHDS HIGHTR LOWDS LOWTR SIZE OLDOV FAC FACSTR SGNFLG BITS ARG ARISGN FACOV FBUFPT TXTPTR`.split(' ');
  const B = Object.fromEntries(names.map(name => [name, 0]));
  const aliases = { INTEGR:'CHARAC', KIMY:'DIMFLG', GARBFL:'DORES', POKER:'LINNUM', INDEX:'INDEX1', LSTPNT:'FORPNT', ANDMSK:'FORPNT', VARTXT:'OPPTR', DOMASK:'TANSGN', GRBPNT:'DEFPNT', DEGREE:'SGNFLG', BUFPTR:'FBUFPT', STRNG2:'FBUFPT', POLYPT:'FBUFPT', CURTOL:'FBUFPT', ARYPNT:'HIGHDS', GRBTOP:'LOWTR', DECCNT:'LOWDS', DPTFLG:'LOWTR' };
  for (const [alias, target] of Object.entries(aliases)) Object.defineProperty(B, alias, { get() { return B[target]; }, set(v) { B[target] = v; }, enumerable: true });
  const state = { MEM: new Uint8Array(65536), B, A:0, X:0, Y:0, SP:255, F:0, C:false, Z:false, N:false, V:false, DSCTMP:new Uint8Array(3), STRNG1:0, TEMPF1:0, TEMPF2:0, TEMPF3:0, services };
  state.PSHA = value => { state.MEM[0x100 + state.SP] = byte(value); state.SP = byte(state.SP - 1); };
  state.PLA = () => { state.SP = byte(state.SP + 1); return state.MEM[0x100 + state.SP]; };
  state.rd16 = address => state.MEM[word(address)] | (state.MEM[word(address + 1)] << 8);
  state.wr16 = (address, value) => { state.MEM[word(address)] = low(value); state.MEM[word(address + 1)] = high(value); };
  return state;
}
