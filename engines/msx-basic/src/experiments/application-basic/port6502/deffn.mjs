/* JavaScript port of cport/deffn.c (BASIC-M6502-CPORT, MIT).
 * ctx: MEM, B.{CURLIN,TXTPTR}, X, services {CHRGOT,CHRGET,SNERR,
 * ERROR,FRMEVL_C,expr_variable_by_name}. Error callbacks must throw.
 * The C double variables are read as little-endian 8-byte values, matching
 * the reference host's storage; no claim of MSX numeric compatibility.
 */
import {isDirectMode} from './direct-mode.mjs';
export function createDefFunctions(ctx) {
  const functions = Array.from({ length: 26 }, () => ({ used: false }));
  const { B, MEM, services: s } = ctx;
  const FNTK = 164, EQULTK = 177, ERRID = 22, ERRUF = 34;
  const chr = code => code >= 65 && code <= 90;
  const nameChar = code => chr(code) || (code >= 48 && code <= 57);
  function parseName() {
    let c = s.CHRGOT();
    if (!chr(c)) s.SNERR();
    const n0 = c; let n1 = 0;
    s.CHRGET(); c = s.CHRGOT();
    if (nameChar(c)) {
      n1 = c; s.CHRGET();
      while (nameChar(s.CHRGOT())) s.CHRGET();
    }
    if (s.CHRGOT() === 37 || s.CHRGOT() === 36) s.SNERR();
    return [n0, n1];
  }
  function lookup(n0, n1, allocate) {
    let free;
    for (const fn of functions) {
      if (fn.used && fn.name0 === n0 && fn.name1 === n1) return fn;
      if (!fn.used && !free) free = fn;
    }
    if (allocate && free) return free;
    ctx.X = ERRUF; s.ERROR();
    throw new Error('ERROR callback returned');
  }
  const syntax = expected => { if (s.CHRGOT() !== expected) s.SNERR(); s.CHRGET(); };
  return {
    def_clear() { for (const fn of functions) fn.used = false; },
    def_has_definitions() { return functions.some(fn=>fn.used); },
    def_plan_renum(resolve) {
      const updates=functions.filter(fn=>fn.used).map(fn=>({fn,...resolve(fn.line,fn.expression)}));
      return ()=>{for(const update of updates){update.fn.line=update.line;update.fn.expression=update.expression;}};
    },
    // Snapshot metadata only. Addresses refer to the current program image;
    // callers must not retain them across program edits or a new RUN.
    def_get_definition(n0,n1) {
      const fn=functions.find(entry=>entry.used && entry.name0===n0 && entry.name1===n1);
      if(!fn)return null;
      return {name0:fn.name0,name1:fn.name1,parameters:fn.parameters.map(pair=>[...pair]),expression:fn.expression,line:fn.line};
    },
    DEF() {
      if (isDirectMode(ctx)) { ctx.X = ERRID; s.ERROR(); }
      syntax(FNTK);
      const [n0, n1] = parseName(); syntax(40);
      const parameters = [];
      do { parameters.push(parseName()); if (s.CHRGOT() !== 44) break; s.CHRGET(); } while (true);
      syntax(41); syntax(EQULTK);
      const fn = lookup(n0, n1, true);
      Object.assign(fn, { used: true, name0: n0, name1: n1, parameters, expression: B.TXTPTR, line: B.CURLIN });
      while (MEM[B.TXTPTR] !== 0 && MEM[B.TXTPTR] !== 58) B.TXTPTR = (B.TXTPTR + 1) & 0xffff;
      s.CHRGOT();
    },
    def_eval_call() {
      syntax(FNTK); const [n0, n1] = parseName(); const fn = lookup(n0, n1, false);
      syntax(40); const args = [];
      do { args.push(s.FRMEVL_C()); if (s.CHRGOT() !== 44) break; s.CHRGET(); } while (true);
      syntax(41); if (args.length !== fn.parameters.length) s.SNERR();
      const returnText = B.TXTPTR, returnLine = B.CURLIN;
      const view = new DataView(MEM.buffer, MEM.byteOffset, MEM.byteLength);
      const saved = [];
      try {
        for (let i=0; i<args.length; i++) {
          const parameter = s.expr_variable_by_name(...fn.parameters[i], true);
          if (parameter < 0 || parameter + 8 > MEM.length) throw new RangeError('C double variable is outside memory');
          saved.push([parameter, view.getFloat64(parameter, true)]);
          view.setFloat64(parameter, args[i], true);
        }
        B.TXTPTR = fn.expression; B.CURLIN = fn.line;
        const result = s.FRMEVL_C(); const terminator = s.CHRGOT();
        if (terminator !== 0 && terminator !== 58) s.SNERR();
        return result;
      } finally {
        for (let i=saved.length-1; i>=0; i--) view.setFloat64(saved[i][0], saved[i][1], true);
        B.TXTPTR = returnText; B.CURLIN = returnLine; s.CHRGOT();
      }
    },
  };
}
