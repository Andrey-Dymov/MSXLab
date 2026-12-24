import { encodeMsxText } from '../msx-encoding.mjs';
import {isDirectMode} from './direct-mode.mjs';
import { createMsxGrp } from './msx-grp.mjs';
// io.c from BASIC-M6502-CPORT: host interactions are supplied explicitly.
// The synchronous channel interface uses read(), write(byte), close().
const BUF = 0x0200, BUFLEN = 240, ERRFD = 28;
export function createIO(state, host = {}) {
  const channels = new Array(256);
  let pendingBreak = false;
  let printerOutput = false, printerColumn = 0, printerSaved = null, printerWrites = 0;
  // The virtual printer has its own paper width. SCREEN/WIDTH changes only
  // the display; they must never insert line breaks into LPRINT output.
  const printerWidth = host.printerWidth ?? 80;
  if (!Number.isInteger(printerWidth) || printerWidth < 1 || printerWidth > 255) throw new RangeError('Недопустимая ширина принтера');
  const readChar = host.readChar ?? (() => -1);
  const writeChar = host.writeChar ?? (() => {});
  const error = host.error ?? (() => { throw new Error('BASIC I/O error'); });
  function io_open_channel(channel, path, mode, {recordLength=256}={}) {
    channel &= 255;
    if (!channel || channels[channel]) return false;
    const isGrp=!!state.services?.IS_MSX && String(path).trim().toUpperCase()==='GRP:';
    const isNull=!!state.services?.IS_MSX && /^NUL:?$/i.test(String(path).trim());
    const isPrinter=!!state.services?.IS_MSX && /^(?:LPT:?|PRN|LST)$/i.test(String(path).trim());
    const isScreen=!!state.services?.IS_MSX && /^(?:CRT:?|CON)$/i.test(String(path).trim());
    if(isGrp && mode!=='wb') return false;
    if(isNull && !['rb','wb','ab'].includes(mode))return false;
    if(isPrinter && (!(mode==='wb'||(mode==='ab' && /^(?:PRN|LST)$/i.test(String(path).trim())))||typeof host.writePrinter!=='function'))return false;
    if(isScreen && !(mode==='wb'||(mode==='ab' && /^CON$/i.test(String(path).trim()))))return false;
    const stream = isGrp ? createMsxGrp({state,characterPatterns:host.characterPatterns,onChange:host.videoChanged}) : isNull ? {read(){return -1;},write(){return true;},size(){return 0;},close(){}} : (isPrinter||isScreen) ? {write(){return true;},close(){}} : host.openChannel?.(path, mode);
    if (!stream) return false;
    let openSize;
    if((mode==='wb'||mode==='ab')&&typeof stream.size==='function')try{openSize=stream.size();}catch{/* Host did not supply a usable LOF size. */}
    let locSize;
    if(mode==='rb'&&typeof stream.size==='function')try{locSize=stream.size();}catch{/* Host did not supply a usable LOC size. */}
    channels[channel] = { stream, mode, recordLength, buffer:mode==='random'?new Uint8Array(recordLength):null, bufferPosition:0, lastRecord:0, openSize, locSize, locReads:0, locWrites:0, readable: mode==='rb', writable: mode[0] === 'w' || mode[0] === 'a', pending: null, isGrp, isNull, isPrinter, isScreen, path: String(path).trim().replace(/^A:/i,'') };
    return true;
  }
  function io_close_channel(channel) {
    channel &= 255; if (!channel) return;
    if (state.B.CHANNL === channel) state.B.CHANNL = 0;
    channels[channel]?.stream.close?.(); channels[channel] = undefined;
  }
  function io_channel_open(channel) { return !!channels[channel & 255]; }
  function io_standard_path_open(path,mode) {
    const key=String(path).trim().replace(/^A:/i,'');
    return channels.some(entry=>entry&&!entry.isGrp&&!entry.isNull&&!entry.isPrinter&&!entry.isScreen&&(entry.mode==='rb'||entry.mode==='wb'||entry.mode==='ab'||entry.mode==='random')&&entry.path.toUpperCase()===key.toUpperCase()&&
      (mode==='rb'&&entry.mode==='rb' ? entry.path===key : !(['rb','random'].includes(mode)&&['rb','random'].includes(entry.mode))));
  }
  function io_channel_readable(channel) { return !!channels[channel & 255]?.readable; }
  function io_capture_suspended_input(channel) {
    channel &= 255;const entry=channels[channel],reads=entry?.locReads,pending=entry?.pending;
    return {isCurrent:()=>channels[channel]===entry && entry?.locReads===reads && entry?.pending===pending};
  }
  function io_channel_lof(channel) {
    const entry=channels[channel & 255];if(!channel||!entry)return null;
    if(entry.mode==='random'&&typeof entry.stream.size==='function')return entry.stream.size();
    if(entry.mode==='wb'||entry.mode==='ab')return entry.openSize;
    if(!entry.readable||typeof entry.stream.size!=='function')return undefined;
    return entry.stream.size();
  }
  function io_channel_random(channel) {const entry=channels[channel & 255];return entry?.mode==='random'?entry:null;}
  function io_field_detach(address) {for(const entry of channels)if(entry?.fields)entry.fields=entry.fields.filter(field=>field.address!==address);}
  function io_field_move(start,end,delta) {for(const entry of channels)for(const fields of [entry?.fields,entry?.pendingFields])for(const field of fields??[])if(field.address>=start&&field.address<end)field.address+=delta;}
  function io_field_forget_range(start,end) {for(const entry of channels)if(entry?.fields)entry.fields=entry.fields.filter(field=>field.address<start||field.address>=end);}
  function io_field_update(address,bytes) {
    const changed=[];
    for(const entry of channels){const field=entry?.fields?.find(item=>item.address===address);if(!field)continue;
      entry.buffer.set(bytes.subarray(0,field.length),field.offset);
      for(const other of entry.fields)if(other.address!==address && other.offset<field.offset+field.length && field.offset<other.offset+other.length)changed.push({address:other.address,bytes:entry.buffer.slice(other.offset,other.offset+other.length)});
    }
    return changed;
  }
  function io_channel_loc(channel) {
    const entry=channels[channel & 255];if(!channel||!entry)return null;
    if(entry.mode==='random')return entry.lastRecord;
    if(entry.mode==='rb'&&Number.isSafeInteger(entry.locSize)&&entry.locSize>=0)
      return Math.min(entry.locSize,Math.max(1,Math.ceil(entry.locReads/256))*256);
    if(entry.mode==='wb')return Math.floor(entry.locWrites/256)*256;
    // APPEND is sequential output as well; count bytes written since OPEN.
    if(entry.mode==='ab'&&!entry.isNull&&!entry.isPrinter&&!entry.isScreen)return Math.floor(entry.locWrites/256)*256;
    return undefined;
  }
  function io_close_all() { if(state.msxPreserveChannels)return;for (let channel = 1; channel < 256; channel++) io_close_channel(channel); state.B.CHANNL = 0; }
  function io_select_output(channel) { channel &= 255; if (channel && !channels[channel]?.writable && channels[channel]?.mode!=='random') return false; state.B.CHANNL = channel; const entry=channels[channel]; if(entry?.isGrp) { entry.savedColumn=state.B.TRMPOS; state.B.TRMPOS=Math.max(0,Math.trunc((state.graphicsCursor?.x??0)/8)); } else if(entry?.isPrinter){entry.savedColumn=state.B.TRMPOS;state.B.TRMPOS=printerColumn;printerOutput=true;} return true; }
  // A suspended PRINT# must not resume into a later OPEN using the same number.
  // Printer writes are tracked globally because LPRINT and PRN/LST share a
  // device. Display leases also check their actual text or graphics cursor.
  function io_capture_suspended_output(channel) {
    channel &= 255;const entry=channels[channel];
    if(!channel||!entry||!['wb','ab'].includes(entry.mode))return null;
    if(entry.isScreen && typeof state.msxTextBuffer?.cursorState!=='function')return null;
    const position=()=>{
      if(entry.isScreen){const c=state.msxTextBuffer.cursorState(),t=state.textCursor??{};return JSON.stringify([state.screenMode,state.B.LINWID,state.B.TRMPOS,c.x,c.y,c.columns,t.x,t.y]);}
      if(entry.isGrp){const c=state.graphicsCursor??{};return JSON.stringify([state.screenMode,c.x,c.y,entry.locWrites]);}
      return entry.isPrinter?printerWrites:entry.locWrites;
    };
    return {isCurrent:()=>channels[channel]===entry,position,sharedText:!!entry.isScreen};
  }
  function io_release_channel() { const entry=channels[state.B.CHANNL]; if(entry?.isPrinter){printerColumn=state.B.TRMPOS;printerOutput=false;} if((entry?.isGrp||entry?.isPrinter) && entry.savedColumn!==undefined) { state.B.TRMPOS=entry.savedColumn; delete entry.savedColumn; } state.B.CHANNL = 0; }
  function io_begin_printer() {
    if (typeof host.writePrinter !== 'function') throw new Error('Виртуальный принтер недоступен');
    printerSaved = { channel: state.B.CHANNL, column: state.B.TRMPOS };
    state.B.CHANNL = 0; state.B.TRMPOS = printerColumn; printerOutput = true;
  }
  function io_end_printer() {
    if (!printerSaved) return;
    printerColumn = state.B.TRMPOS; printerOutput = false;
    state.B.CHANNL = printerSaved.channel; state.B.TRMPOS = printerSaved.column; printerSaved = null;
  }
  // Copying a prepared printer file sends its bytes without inserting PRINT
  // line breaks. Track the printable column for subsequent LPRINT calls.
  function io_raw_printer_byte(value) {
    if(!printerOutput)throw new Error('Виртуальный принтер не выбран');
    const byte=value&255;printerWrites++;host.writePrinter(byte);
    if(byte===13)state.B.TRMPOS=0;
    else if(byte===8)state.B.TRMPOS=Math.max(0,state.B.TRMPOS-1);
    else if(byte>=32){if(state.B.TRMPOS>=printerWidth)state.B.TRMPOS=0;state.B.TRMPOS++;}
  }
  function readRaw(entry) {
    if(entry.mode==='random') {
      if(entry.bufferPosition>=entry.buffer.length){state.msxNextErrorNumber=50;state.X=ERRFD;error();}
      return entry.buffer[entry.bufferPosition++];
    }
    const result=entry.stream.read();if(result>=0)entry.locReads++;return result;
  }
  function channelRead(entry) { if (entry.pending !== null) { const result = entry.pending; entry.pending = null; return result; } return readRaw(entry); }
  function io_read_channel_char(channel) { const entry = channels[channel & 255]; if (!channel || !entry?.readable) return -2; const ch = channelRead(entry); return ch < 0 ? ch : ch & 255; }
  function io_read_input_field(channel, buffer, isString) {
    const entry=channels[channel & 255]; if(!channel || !entry?.readable)return -1;
    const afterComma=!!entry.inputAfterComma;entry.inputAfterComma=false;
    let c; do { c=channelRead(entry); } while(c===32||c===9);
    if(afterComma&&(c===13||c===10||c===26||c<0)){
      if(c===13){const next=channelRead(entry);if(next!==10&&next>=0)entry.pending=next;}else if(c===26)entry.pending=c;
      if(!isString){buffer[0]=48;buffer[1]=0;}else buffer[0]=0;return 1;
    }
    if(c===13||c===10){if(c===13){const next=channelRead(entry);if(next!==10&&next>=0)entry.pending=next;}if(isString)buffer[0]=0;else{buffer[0]=48;buffer[1]=0;}return 1;}
    while(c===13||c===10||c===32||c===9)c=channelRead(entry);
    if(c===26){entry.pending=c;return 0;}if(c<0)return 0;
    if(c===44){entry.inputAfterComma=true;if(!isString){buffer[0]=48;buffer[1]=0;}else buffer[0]=0;return 1;}
    let n=0, quoted=isString && c===34;
    if(quoted){buffer[n++]=c;c=channelRead(entry);}
    while(c>=0 && c!==26){
      if(quoted ? c===34 : (c===44||c===13||c===10||(!isString&&(c===32||c===9)))) break;
      if(n+2>=buffer.length)return -3;buffer[n++]=c;c=channelRead(entry);
    }
    // The observed MSX numeric INPUT# rejects a bare LF following digits.
    if(state.services?.IS_MSX && !isString && n>0 && c===10 && buffer.subarray(0,n).every(byte=>byte>=48&&byte<=57)){
      if(entry.mode!=='rb')return -4;
      // A final LF may terminate a numeric field; a bare LF followed by
      // further data is rejected. Preserve the lookahead for error recovery.
      const next=channelRead(entry);entry.pending=next;
      if(next!==-1 && next!==26)return -4;
    }
    if(quoted){if(c===-1||c===26){if(c===26)entry.pending=c;buffer[n++]=34;}else{if(c!==34)return -1;buffer[n++]=c;let next=channelRead(entry);while(next===32||next===9)next=channelRead(entry);if(next===44)entry.inputAfterComma=true;else if(next===13){const lf=channelRead(entry);if(lf!==10&&lf>=0)entry.pending=lf;}else if(next>=0&&next!==10)entry.pending=next;}}
    else if(c===26) entry.pending=c;
    else if(c===13){const next=channelRead(entry);if(next!==10&&next>=0)entry.pending=next;}
    else if(c===44)entry.inputAfterComma=true;
    else if(!isString&&(c===32||c===9)){
      let next=channelRead(entry);while(next===32||next===9)next=channelRead(entry);
      if(next===13){const lf=channelRead(entry);if(lf!==10&&lf>=0)entry.pending=lf;}
      else if(next===44)entry.inputAfterComma=true;else if(next>=0&&next!==10)entry.pending=next;
    }
    buffer[n]=0;return 1;
  }
  // Peek without consuming the next byte: EOF may precede INPUT/LINE INPUT.
  function io_channel_eof(channel) {
    const entry = channels[channel & 255];
    if (!channel || !entry?.readable || entry.mode!=='rb') return null;
    if (entry.pending === null) entry.pending = readRaw(entry);
    if (entry.pending < -1) return null;
    return entry.pending === -1 || entry.pending === 0x1a;
  }
  function io_read_channel_line(channel, buffer, capacity) {
    const entry = channels[channel & 255]; if (!channel || !entry?.readable || !capacity) return -1;
    let length = 0, ch;
    while ((ch = channelRead(entry)) >= 0) {
      if (state.services?.IS_MSX && ch === 26) { entry.pending = ch; if(!length)return 0; break; }
      if (ch === 13 || ch === 10) { if (ch === 13) { const next = channelRead(entry); if (next !== 10 && next >= 0) entry.pending = next; } break; }
      if (length + 1 >= capacity) { while ((ch = channelRead(entry)) >= 0 && ch !== 13 && ch !== 10) {} buffer[0] = 0; return -1; }
      buffer[length++] = ch & 255;
    }
    if (ch === -2) return -1;
    if (ch === -1 && length === 0) return 0;
    buffer[length] = 0; return 1;
  }
  function chrgot_fetch() { const ch = state.MEM[state.B.TXTPTR & 65535]; state.A = ch; state.Z = ch === 58 || ch === 0; state.C = ch < 48 || ch > 57; return ch; }
  const isWhitespace = ch => ch === 32 || (state.services?.IS_MSX && ch === 9);
  function CHRGET() { do { state.B.TXTPTR = (state.B.TXTPTR + 1) & 65535; } while (isWhitespace(state.MEM[state.B.TXTPTR])); return chrgot_fetch(); }
  function CHRGOT() { return isWhitespace(state.MEM[state.B.TXTPTR & 65535]) ? CHRGET() : chrgot_fetch(); }
  function INLIN() {
    const line = host.readLine?.(); state.io_eof = line == null;
    const text = encodeMsxText((line ?? '').replace(/[\r\n]+$/, '')).slice(0, BUFLEN - 1);
    for (let i = 0; i < text.length; i++) state.MEM[BUF + i] = text[i];
    state.MEM[BUF + text.length] = 0; state.A = 0; state.X = 255; state.Y = 1; return BUF - 1;
  }
  function INCHR() { const ch = readChar(); const c = typeof ch === 'string' ? (ch ? encodeMsxText(Array.from(ch)[0])[0] : 0) : ch < 0 ? 0 : ch & 255; if (c === 15) state.B.CNTWFL = (~state.B.CNTWFL) & 255; state.A = c; return c; }
  // INKEY$ polls without waiting: -1/null means an empty keyboard buffer.
  function io_read_key() {
    const ch = readChar();
    if (typeof ch === 'string') return ch.length ? encodeMsxText(Array.from(ch)[0])[0] : -1;
    return Number.isInteger(ch) && ch >= 0 && ch <= 255 ? ch : -1;
  }
  function OUTCH(c) {
    c &= 255; if (printerOutput) {printerWrites++;return host.writePrinter?.(c);} if (!state.B.CHANNL) return writeChar(c);
    const entry = channels[state.B.CHANNL];
    if(entry?.isScreen)return writeChar(c);
    if(entry?.mode==='random') {
      if(entry.bufferPosition>=entry.buffer.length){state.msxNextErrorNumber=50;state.X=ERRFD;error();}
      const position=entry.bufferPosition++;entry.buffer[position]=c;
      for(const field of entry.fields??[])if(position>=field.offset && position<field.offset+field.length && state.MEM[field.address]===field.length){
        const ptr=state.rd16((field.address+1)&65535);state.MEM[(ptr+position-field.offset)&65535]=c;
      }
      return;
    }
    if (!entry?.writable || entry.stream.write(c) === false) { io_release_channel(); state.X = ERRFD; error(); }
    entry.locWrites++;
  }
  function OUTDO(c) {
    c &= 255;
    if (state.B.CNTWFL & 128) { state.A = c & 127; state.Z = state.A === 0; return; }
    if ((!state.B.CHANNL||printerOutput||channels[state.B.CHANNL]?.isScreen) && c >= 32) { if (state.B.TRMPOS === (printerOutput ? printerWidth : state.B.LINWID)) CRDO(); state.B.TRMPOS = (state.B.TRMPOS + 1) & 255; }
    else if (channels[state.B.CHANNL]?.isGrp && c >= 32) state.B.TRMPOS = (state.B.TRMPOS + 1) & 255;
    OUTCH(c); state.A = c; state.Z = state.A === 0;
  }
  function CRFIN() { state.B.TRMPOS = 0; state.A = (state.A ^ 255) & 255; }
  function CRDO() { if (!state.B.CHANNL) state.B.TRMPOS = 13; OUTDO(13); OUTDO(10); CRFIN(); }
  function OUTSPC() { OUTDO(32); } function OUTQST() { OUTDO(63); }
  function outs(text) { for (const c of text) { const code = c.charCodeAt(0); if (!code) break; OUTDO(code); } }
  function out_uint(value) { outs(String(value & 65535)); }
  function io_read_input_key() {
    if(typeof host.readInputChar!=='function')return io_read_key();
    const ch=host.readInputChar();
    if(typeof ch==='string')return ch.length?encodeMsxText(Array.from(ch)[0])[0]:-1;
    return Number.isInteger(ch)&&ch>=0&&ch<=255?ch:-1;
  }
  function ISCNTC() { if (!pendingBreak) return; pendingBreak = false; state.B.OLDTXT = state.B.TXTPTR; state.B.OLDLIN = state.B.CURLIN; outs('BREAK'); if (!isDirectMode(state)) host.inprt?.(); if (state.RECOVER_ARMED) host.recover?.(); }
  return { io_open_channel, io_close_channel, io_channel_open, io_standard_path_open, io_channel_readable, io_capture_suspended_input, io_channel_lof, io_channel_loc, io_channel_random, io_field_detach, io_field_move, io_field_forget_range, io_field_update, io_close_all, io_select_output, io_capture_suspended_output, io_release_channel, io_begin_printer, io_end_printer, io_raw_printer_byte, io_mark_printer_changed(){printerWrites++;}, io_printer_column: () => printerOutput ? state.B.TRMPOS : printerColumn, io_read_input_key, io_read_channel_line, io_read_channel_char, io_read_input_field, io_channel_eof, io_read_key, CHRGET, CHRGOT, INLIN, INCHR, OUTDO, OUTCH, OUTSPC, OUTQST, CRFIN, CRDO, outs, out_uint, ISCNTC, signalBreak() { pendingBreak = true; } };
}
