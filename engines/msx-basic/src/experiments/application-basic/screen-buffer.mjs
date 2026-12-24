import { decodeMsxByte } from './msx-encoding.mjs';
// Text cursor over the active VRAM name table; a local buffer remains for
// standalone consumers and non-text modes.
export function createScreenBuffer({video, isTextMode = () => true} = {}) {
  let lines = Array.from({length: 24}, () => []), x = 0, y = 0, columns = 40;
  const active = () => !!video && isTextMode();
  const get = (column,row) => active() ? video.readTextName(column,row) : (lines[row][column] ?? 32);
  const put = (column,row,value) => { if(active()) video.writeTextName(column,row,value); else lines[row][column]=value; };
  function clear() { lines = Array.from({length: 24}, () => []); if(active()) for(let r=0;r<24;r++)for(let c=0;c<columns;c++)put(c,r,32); x = y = 0; }
  function locate(column, row) { x = Math.max(0, Math.min(columns - 1, column)); y = Math.max(0, Math.min(23, row)); }
  function setWidth(value) { columns = value; x = Math.min(x, columns - 1); }
  function nextLine() { if (++y >= 24) { if(active()) { for(let r=0;r<23;r++)for(let c=0;c<columns;c++)put(c,r,get(c,r+1)); for(let c=0;c<columns;c++)put(c,23,32); } else { lines.shift(); lines.push([]); } y = 23; } }
  function write(value) {
    const c = value & 255;
    if (c === 13) { x = 0; return; }
    if (c === 10) { nextLine(); return; }
    if (c < 32) return;
    if (x >= columns) { x = 0; nextLine(); }
    if(!active()) while (lines[y].length < x) lines[y].push(32);
    put(x++,y,c);
  }
  function text() {
    const out = rows().map(line => line.map(decodeMsxByte).join('').replace(/\s+$/, ''));
    while (out.length && !out.at(-1)) out.pop();
    return out.join('\n');
  }
  function rows() { return active() ? Array.from({length:24},(_,r)=>Array.from({length:columns},(_,c)=>get(c,r))) : lines.map(line => line.slice(0, columns)); }
  // Keep the delayed wrap internally: a following CR/LF must not scroll twice.
  // Visually the next input position is the start of the following row.
  function cursor() { return x >= columns ? {x: 0, y: Math.min(y + 1, 23)} : {x, y}; }
  // Unlike cursor(), this retains delayed wrap for suspend/resume checks.
  function cursorState() { return {x,y,columns}; }
  return {clear, locate, write, text, rows, cursor, cursorState, setWidth};
}
