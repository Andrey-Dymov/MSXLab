// READY/MAIN, line storage and dispatch from BASIC-M6502-CPORT repl.c.
// Host input and file I/O are supplied by callbacks; 6502 errors unwind via JS exceptions.
import { BUF, BUFLEN, byte, word, high, low } from './state.mjs';
import {isDirectMode, setDirectMode} from './direct-mode.mjs';
import { TOKENS, NUM_STMTS, RESLST, READY_MSG } from './tables.mjs';
import { CRUNCH } from './crunch.mjs';
import { assignMsxMid } from './msx-mid-assignment.mjs';
import { tryMsxTraceStatement, emitMsxTraceLine } from './msx-trace.mjs';
import { tryMsxErase } from './msx-erase.mjs';
import { tryMsxLlist } from './msx-llist.mjs';
import { tryMsxStringSet } from './msx-string-set.mjs';
import { tryMsxDefUsr } from './msx-def-usr.mjs';
import { tryMsxDelete } from './msx-delete.mjs';
import { tryMsxRenum } from './msx-renum-direct.mjs';
import { tryMsxDefstr } from './msx-defstr.mjs';
import { tryMsxDefdbl } from './msx-defdbl.mjs';
import { tryMsxOut } from './msx-ports.mjs';
import { pollMsxWait } from './msx-wait.mjs';
import { rejectMsxBaseWrite } from './msx-base.mjs';
import { tryMsxMotor } from './msx-motor.mjs';
import { tryMsxCload } from './msx-cload.mjs';
import { tryMsxDsko } from './msx-dsko.mjs';
import { tryMsxCircle } from './msx-circle.mjs';
import { tryMsxDraw } from './msx-draw.mjs';
import { encodeMsxText, decodeMsxByte } from '../msx-encoding.mjs';

export function createRepl(s, deps = {}) {
  const { B, MEM } = s;
  const get = name => {
    const fn = deps[name] ?? s.services?.[name];
    if (typeof fn !== 'function') throw new Error(`Missing BASIC dependency: ${name}`);
    return fn;
  };
  const call = (name, ...args) => get(name)(...args);
  const chrget = () => call('CHRGET');
  const crunch = () => (deps.CRUNCH ?? (() => CRUNCH(s)))();
  const snerr = () => { call('SNERR'); throw new Error('SNERR returned unexpectedly'); };
  const rd16 = addr => s.rd16(word(addr));
  const wr16 = (addr, value) => s.wr16(word(addr), value);

  function LINGET() {
    B.LINNUM = 0;
    for (;;) {
      if (s.C) return;
      const digit = byte(s.A - 48); B.CHARAC = digit;
      if (s.services?.IS_MSX) { const next=B.LINNUM*10+digit; if(next>65529)snerr(); B.LINNUM=next; }
      else { if (high(B.LINNUM) >= 25) snerr(); B.LINNUM = word(B.LINNUM * 10 + digit); }
      chrget();
    }
  }
  function execOne() {
    if (s.services?.IS_MSX && !isDirectMode(s)) s.msxLastExecutedLine=B.CURLIN;
    if(s.services?.IS_MSX && !s.msxErrorActive) s.msxStatement={ptr:B.TXTPTR,line:B.CURLIN,sp:s.SP};
    chrget(); if (s.Z) return;
    if (s.A===66 && rejectMsxBaseWrite(s, s.services)) return;
    if (tryMsxTraceStatement(s, s.services)) return;
    if (tryMsxErase(s, s.services)) return;
    if (tryMsxLlist(s, s.services)) return;
    if (tryMsxStringSet(s, s.services)) return;
    if (tryMsxCircle(s, s.services, s.services.msxCircleChanged)) return;
    if (tryMsxDraw(s, s.services, s.services.msxDrawChanged)) return;
    if (tryMsxDefUsr(s, s.services)) return;
    if (tryMsxDefstr(s, s.services)) return;
    if (tryMsxDefdbl(s, s.services)) return;
    if (tryMsxMotor(s, s.services)) return;
    if (tryMsxCload(s, s.services)) return;
    if (tryMsxDsko(s, s.services)) return;
    if (tryMsxOut(s, s.services)) return;
    if (tryMsxDelete(s, s.services)) return;
    if (tryMsxRenum(s, s.services)) return;
    // CRUNCH stores BSAVE as the literal B followed immediately by the SAVE
    // token. Spaces are retained, so ordinary B assignments stay untouched.
    if (s.services?.IS_MSX && s.A===66 && MEM[(B.TXTPTR+1)&65535]===TOKENS.SAVETK) {
      chrget();chrget();s.services.msxBsave();return;
    }
    // FILES has no free single-byte token; recognize its literal spelling only
    // at statement start, leaving identifiers such as FILESIZE untouched.
    if (s.services?.IS_MSX && s.A===70 && [73,76,69,83].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+5)&65535];
      if(next===0 || next===58 || next===32 || next===9 || next===34) {
        for(let i=0;i<5;i++)chrget();s.services.msxFiles();return;
      }
    }
    if (s.services?.IS_MSX && s.A===78 && [65,77,69].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+4)&65535];
      if(next===32 || next===9 || next===34) {
        for(let i=0;i<4;i++)chrget();s.services.msxName();return;
      }
    }
    if (s.services?.IS_MSX && s.A===75 && [73,76,76].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+4)&65535];
      if(next===32 || next===9 || next===34) {
        for(let i=0;i<4;i++)chrget();s.services.msxKill();return;
      }
    }
    if (s.services?.IS_MSX && s.A===67 && [79,80,89].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+4)&65535];
      if(next===32 || next===9 || next===34) {
        for(let i=0;i<4;i++)chrget();s.services.msxCopy();return;
      }
    }
    if (s.services?.IS_MSX && s.A===76 && [70,73,76,69,83].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+6)&65535];
      if(next===0 || next===58 || next===32 || next===9 || next===34) {
        for(let i=0;i<6;i++)chrget();s.services.msxFiles(true);return;
      }
    }
    if (s.services?.IS_MSX && s.A===77 && [69,82,71,69].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+5)&65535];
      if(next===32 || next===9 || next===34) {
        for(let i=0;i<5;i++)chrget();s.services.msxMerge();return;
      }
    }
    if (s.services?.IS_MSX && s.A===77 && [65,88,70,73,76,69,83].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+8)&65535];
      if(next===TOKENS.EQULTK || next===32 || next===9) {
        for(let i=0;i<8;i++)chrget();s.services.msxMaxfiles();return;
      }
    }
    if (s.services?.IS_MSX && s.A===80 && MEM[(B.TXTPTR+1)&65535]===85 && MEM[(B.TXTPTR+2)&65535]===84) {
      const next=MEM[(B.TXTPTR+3)&65535];
      if(next===35 || next===32 || next===9 || next===40 || (next>=48&&next<=57)) { for(let i=0;i<3;i++)chrget();s.services.PUT();return; }
    }
    if (s.services?.IS_MSX && s.A===70 && [73,69,76,68].every((v,i)=>MEM[(B.TXTPTR+1+i)&65535]===v)) {
      const next=MEM[(B.TXTPTR+5)&65535];
      if(next===35 || next===32 || next===9 || next===40 || (next>=48&&next<=57)) { for(let i=0;i<5;i++)chrget();s.services.FIELD();return; }
    }
    // MSX tokenized programs include a colon before ELSE. Once reached from
    // a true branch, ELSE has the same skip-to-end behavior as REM.
    if (s.services?.IS_MSX && s.A === 0xf0) { while(MEM[B.TXTPTR]!==0)B.TXTPTR=word(B.TXTPTR+1);return; }
    if (s.services?.IS_MSX && s.A === 201) { chrget(); assignMsxMid(s, s.services); return; }
    // A bare RUN in a STOP handler abandons the suspended statement and
    // starts the program again; it must not resume the old INPUT$ later.
    if(s.services?.IS_MSX && s.msxPendingStopEvent && s.A===TOKENS.RUNTK) {
      let p=word(B.TXTPTR+1);while(MEM[p]===32||MEM[p]===9)p=word(p+1);
      if(MEM[p]===0||MEM[p]===58||MEM[p]===0xf0)s.services.msxCancelPendingStatement();
    }
    const extension = s.services?.MSX_STATEMENTS?.[s.A];
    if (extension) { chrget(); extension(); return; }
    const t = s.A - TOKENS.ENDTK;
    if (t < 0) { call('LET'); return; }
    if (t >= NUM_STMTS) {
      if (t !== TOKENS.GOTK - TOKENS.ENDTK) snerr();
      chrget(); if (s.A !== TOKENS.TOTK) snerr();
      chrget(); call('GOTO'); return;
    }
    // RETURN with a line number leaves the STOP handler for another
    // statement, so it cannot also resume the interrupted INPUT$ expression.
    // Wait until RETURN succeeds and confirms that it popped the STOP frame.
    const pendingReturn=s.services?.IS_MSX && s.msxPendingStopEvent && s.A===TOKENS.RETURTK ? s.msxPendingStatement : null;
    const pendingReturnDepth=s.msxPendingEventStack?.length??0;
    const pendingRun=s.services?.IS_MSX && s.msxPendingStopEvent && s.A===TOKENS.RUNTK ? s.msxPendingStatement : null;
    chrget();
    const returnHasTarget=!!pendingReturn && s.A!==0 && s.A!==58 && s.A!==0xf0;
    const handler = deps.STMDSP?.[t];
    if (typeof handler !== 'function') throw new Error(`Missing BASIC statement handler: ${t}`);
    handler();
    if(returnHasTarget && (s.msxPendingEventStack?.length??0)<pendingReturnDepth && s.msxPendingStatement===pendingReturn)s.services.msxCancelPendingStatement();
    // A successful RUN with a line number or filename also abandons the
    // interrupted statement. On an error the old continuation stays intact.
    if(pendingRun && s.msxPendingStatement===pendingRun)s.services.msxCancelPendingStatement();
  }
  function NEWSTT({ maxStatements = 1000000, yieldOnLimit = false } = {}) {
    for (let steps = 0; steps < maxStatements; steps++) {
      try { call('ISCNTC'); }
      catch(error) { s.services?.msxCancelPendingStatement?.(); throw error; }
      if(s.services?.IS_MSX && s.msxPendingStatement && s.msxPendingStatement!==s.msxPendingEventStack?.at(-1)?.pending){
        const pending=s.msxPendingStatement;let complete;
        try {
          const event=s.services.msxDispatchEvent?.({breakIfUnhandled:true});
          if(event) {s.msxPendingEventStack??=[];s.msxPendingEventStack.push({kind:event.kind,index:event.index,pending});s.msxPendingStopEvent=true;continue;}
        } catch(error) {s.services.msxCancelPendingStatement();throw error;}
        try { complete=pending.resume(); }
        catch(error) { s.services.msxCancelPendingStatement(); if(error?.msxErrorTrap===true)continue; throw error; }
        if(s.msxPendingStatement!==pending) {
          if(complete===true && s.msxPendingStatement)continue;
          s.services.msxCancelPendingStatement();throw new Error('Suspended BASIC statement changed during resume');
        }
        if(complete===false)return false;
        if(complete!==true){s.services.msxCancelPendingStatement();throw new TypeError('BASIC continuation must return a boolean');}
        s.msxPendingStatement=s.msxPendingEventStack?.at(-1)?.pending??null;
        continue;
      }
      if (high(B.TXTPTR) !== 2) B.OLDTXT = B.TXTPTR;
      if (s.services?.IS_MSX && pollMsxWait(s)) continue;
      if (s.services?.msxDispatchEvent?.()) continue;
      let c = MEM[B.TXTPTR];
      if (s.services?.IS_MSX && c === 0xf0) { while (MEM[B.TXTPTR] !== 0) B.TXTPTR = word(B.TXTPTR + 1); c = 0; }
      if (c === 0) {
        // A direct command ends in the input buffer, which has no next-line
        // link. Bytes after its terminator may belong to an older command.
        if(s.services?.IS_MSX && isDirectMode(s) && high(B.TXTPTR)===2) { if(s.msxPendingStopEvent)s.services?.msxCancelPendingStatement?.(); return true; }
        if (MEM[word(B.TXTPTR + 2)] === 0) { if(s.msxPendingStopEvent)s.services?.msxCancelPendingStatement?.(); return true; }
        B.CURLIN = rd16(word(B.TXTPTR + 3));
        B.TXTPTR = word(B.TXTPTR + 4);
        emitMsxTraceLine(s, s.services);
      } else if (c !== 58) snerr();
      try { execOne(); } catch(error) { if(error?.msxErrorTrap===true) continue; if(s.msxPendingStopEvent)s.services?.msxCancelPendingStatement?.(); throw error; }
    }
    if (yieldOnLimit) return false;
    throw new RangeError('BASIC statement limit reached');
  }
  function GONE(options) { execOne(); return NEWSTT(options); }
  function SCRATH() { if (s.Z) { if(s.services?.IS_MSX){s.msxErrorHandler=0;s.msxErrorActive=false;} call('SCRTCH'); } }
  function storeLine(rejectLong = false) {
    LINGET(); crunch(); B.COUNT = s.Y;
    if (rejectLong && !s.services?.IS_MSX && B.COUNT >= 128) return false;
    call('FNDLIN');
    if (s.C) {
      const nextline = rd16(B.LOWTR);
      let src = nextline, dst = B.LOWTR;
      while (src < B.VARTAB) { MEM[dst] = MEM[src]; dst = word(dst + 1); src = word(src + 1); }
      B.VARTAB = word(B.VARTAB - (nextline - B.LOWTR));
    }
    call('RUNC'); call('LNKPRG');
    if (MEM[BUF] === 0) return true;
    B.HIGHTR = B.VARTAB; B.HIGHDS = word(B.VARTAB + B.COUNT);
    s.A = low(B.HIGHDS); s.Y = high(B.HIGHDS); call('BLTU');
    wr16(BUF - 2, B.LINNUM); B.VARTAB = B.STREND;
    if (s.services?.IS_MSX) {
      for (let offset = B.COUNT - 1; offset >= 0; offset--) MEM[word(B.LOWTR + offset)] = MEM[word(BUF - 4 + offset)];
      s.Y = 255;
    } else {
      for (s.Y = byte(B.COUNT - 1); s.Y < 128; s.Y = byte(s.Y - 1)) MEM[word(B.LOWTR + s.Y)] = MEM[word(BUF - 4 + s.Y)];
    }
    call('RUNC'); call('LNKPRG'); return true;
  }
  function LOADBAS(source) {
    const lines = String(source).split(/\r\n|\n|\r/);
    for (let i = 0; i < lines.length; i++) {
      const line = lines[i];
      const bytes = encodeMsxText(line);
      if (bytes.length > (s.services?.IS_MSX ? 255 : BUFLEN - 1)) throw new RangeError(`Source line ${i + 1} exceeds ${s.services?.IS_MSX ? 255 : BUFLEN - 1} bytes`);
      for (let j = 0; j < bytes.length; j++) MEM[BUF + j] = bytes[j];
      MEM[BUF + bytes.length] = 0; B.TXTPTR = BUF - 1;
      const c = chrget(); if (c === 0) continue;
      setDirectMode(s);
      if (s.C) throw new Error(`Source line ${i + 1}: expected a numbered BASIC line`);
      if (!storeLine(true)) throw new RangeError(`Source line ${i + 1}: crunched BASIC line exceeds 127 bytes`);
    }
    return true;
  }
  function SAVEBAS() {
    let line = B.TXTTAB, result = '';
    while (rd16(line) !== 0) {
      result += `${rd16(word(line + 2))} `;
      let quoted = false, raw = false, comment = false;
      for (let p = word(line + 4); MEM[p] !== 0; p = word(p + 1)) {
        const ch = MEM[p];
        if (ch === 34 && !comment) quoted = !quoted;
        if (ch === 58 && !quoted && !comment) raw = false;
        if (ch < 128 || quoted || raw || comment) result += decodeMsxByte(ch);
        else {
          const token = (s.services?.BASIC_WORDS ?? RESLST).find(entry => entry.token === ch);
          if (!token) throw new Error(`Unknown BASIC token: ${ch}`);
          result += token.word;
          if (token.word === 'REM') comment = true;
          if (token.word === 'DATA') raw = true;
        }
      }
      result += '\n'; line = rd16(line);
    }
    return result;
  }
  function READY() { call('outs', READY_MSG); }
  // The host drives this REPL one input at a time; it owns exception recovery.
  function processLine(input, options) {
    if(s.services?.IS_MSX)s.services.msxCancelPendingStatement();
    const bytes = encodeMsxText(input);
    if (bytes.length > (s.services?.IS_MSX ? 255 : BUFLEN - 1)) throw new RangeError('Input line too long');
    for (let i = 0; i < bytes.length; i++) MEM[BUF + i] = bytes[i];
    MEM[BUF + bytes.length] = 0; B.TXTPTR = BUF - 1;
    const c = chrget(); if (c === 0) return;
    setDirectMode(s);
    if (!s.C) storeLine(false);
    else { crunch(); return GONE(options); }
  }
  function prepareRun() { if(s.services?.IS_MSX){s.services.msxCancelPendingStatement();s.msxErrorHandler=0;s.msxErrorActive=false;s.msxErrorNumber=0;s.msxErrorLine=0;s.msxWaitPending=null;} call('CLEARC'); if(s.services?.IS_MSX)call('msxResetRandom'); call('STXTPT'); }
  function autorun(options) { prepareRun(); return NEWSTT(options); }
  return { LINGET, execOne, NEWSTT, GONE, SCRATH, storeLine, LOADBAS, SAVEBAS, READY, processLine, prepareRun, autorun };
}
