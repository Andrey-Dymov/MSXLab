import { createMachine } from './port6502/machine.mjs';
import { decodeMsxText } from './msx-encoding.mjs';
import { decodeTokenizedProgram } from './tokenized-program.mjs';
const decodeOutput = value => decodeMsxText(Uint8Array.from(value, char => char.charCodeAt(0))).replace(/\r\n/g, '\n');

// Synchronous hosts may provide readCharBlocking() for an INPUT$ wait. It must
// return a character/byte or -1 when input cannot continue; unlike readChar,
// it may block and therefore must not rely on the browser's main event loop.
// INKEY$ always uses the nonblocking readChar callback.
export function runApplicationBasic(source, host = {}) {
  const lines = String(source).split(/\r\n|\n|\r/).filter(line => line.trim());
  if (!lines.length) return '';
  let running = false, armed = false, unavailable = false;
  const machine = createMachine({ ...host, dialect: 'msx', readInputChar() {
    const value=host.readChar?.() ?? -1;
    if(!armed)return value;
    armed=false;
    if((typeof value==='string' && value.length) || (Number.isInteger(value)&&value>=0&&value<=255))return value;
    const next=host.readCharBlocking();
    if(!((typeof next==='string' && next.length)||(Number.isInteger(next)&&next>=0&&next<=255)))unavailable=true;
    return next;
  }, writeChar(value) { if (running) host.writeChar?.(value); } });
  machine.initialize();
  machine.clearOutput();
  running = true;
  const options = { maxStatements: 100000 };
  if (lines.length === 1 && !/^\s*\d/.test(lines[0])) machine.processLine(lines[0], options);
  else { machine.loadText(lines.join('\n')); machine.run(options); }
  while(machine.hasPendingStatement?.() && typeof host.readCharBlocking==='function' && !unavailable) {
    armed=true;
    try { machine.runSlice(100000); }
    catch(error) { machine.cancelPendingStatement();throw error; }
    finally { if(unavailable)armed=false; }
    // A pending non-keyboard continuation must not create a busy loop.
    if(armed){armed=false;break;}
  }
  if(machine.hasPendingStatement?.()) {
    machine.cancelPendingStatement();
    throw new Error('INPUT$: нет доступных символов; используйте асинхронный запуск');
  }
  return decodeOutput(machine.getOutput());
}

// Text programs may be UTF-8 or Russian MSX (KOI-8); FF marks tokenised BASIC.
export function decodeBasicText(bytes) {
  if (!(bytes instanceof Uint8Array)) throw new TypeError('Ожидался файл BASIC.');
  if (bytes.length > 1024 * 1024) throw new RangeError('Файл превышает 1 МБ.');
  if (bytes[0] === 0xff) {
    try { return decodeTokenizedProgram(bytes).source; }
    catch (error) { throw new Error(`Не удалось прочитать бинарный BASIC: ${error.message}`, {cause:error}); }
  }
  let end = bytes.length;
  // Some ASCII exports append CR/LF (or padding spaces) after DOS EOF.
  // Preserve strict rejection when a control marker precedes actual content.
  const eof=bytes.indexOf(0x1a);
  if(eof>=0 && bytes.subarray(eof+1).every(b=>b===9 || b===10 || b===13 || b===32)) end=eof;
  for (let i = 0; i < end; i++) {
    const b = bytes[i];
    if (b === 0x00) throw new Error('Похоже, это бинарный BASIC-файл. Сохраните программу в текстовом формате ASCII.');
    if (b < 0x20 && b !== 9 && b !== 10 && b !== 13) throw new Error('Файл содержит неподдерживаемые управляющие байты.');
  }
  const contents = bytes.subarray(0, end);
  try { return new TextDecoder('utf-8', { fatal: true }).decode(contents); }
  catch { return decodeMsxText(contents); }
}

// Downloaded originals live outside version control; do not silently substitute
// a modified program when the local reference is unavailable.
export async function loadCrazyJump(fetchFile = fetch) {
  const response = await fetchFile('../../../.local/application-basic-examples/crazyjmp.bas');
  if (!response.ok) throw new Error('Локальный пример CrazyJump не найден.');
  return decodeBasicText(new Uint8Array(await response.arrayBuffer()));
}

// Cooperative browser execution keeps rendering, input and cancellation responsive.
export async function runApplicationBasicAsync(source, host = {}, { signal, yieldControl = () => new Promise(resolve => setTimeout(resolve, 0)), sliceSize, frameRate = 50, now = () => performance.now() } = {}) {
  const lines=String(source).split(/\r\n|\n|\r/).filter(line=>line.trim());
  if(!lines.length) return '';
  if (!Number.isFinite(frameRate) || frameRate <= 0) throw new RangeError('Частота кадров должна быть положительной');
  let running=false;
  let machine, nextFrame=now()+1000/frameRate, beepUntil=null;
  const stopped=()=>{machine?.cancelPendingStatement?.();return new DOMException('Выполнение остановлено','AbortError');};
  // A suspended requestAnimationFrame may never fire in a background tab.
  // Let cancellation settle immediately even while the host yield is pending.
  const yieldOrAbort=()=>{
    if(!signal)return Promise.resolve().then(yieldControl);
    if(signal.aborted)return Promise.reject(stopped());
    return new Promise((resolve,reject)=>{
      const abort=()=>{signal.removeEventListener('abort',abort);reject(stopped());};
      signal.addEventListener('abort',abort,{once:true});
      Promise.resolve().then(yieldControl).then(value=>{signal.removeEventListener('abort',abort);resolve(value);},error=>{signal.removeEventListener('abort',abort);reject(error);});
      if(signal.aborted)abort();
    });
  };
  if(signal?.aborted)throw stopped();
  // Approximate MSX1 PAL pace, calibrated against the displayed SCREEN 2
  // workload. The credit uses monotonic time, not the browser refresh rate.
  // It is not a Z80 cycle model. Hidden graphics and text stay unrestricted.
  const graphicsStatementsPerSecond=300, maxGraphicsCredit=30;
  let paceLast=null, paceCredit=0;
  function nextBudget() {
    if(sliceSize!==undefined) return sliceSize;
    const video=machine.state.msxVideo;
    if(machine.state.screenMode!==2 || !(video.register(1)&0x40)) {
      paceLast=null; paceCredit=0; return 1000;
    }
    const current=now();
    if(paceLast===null) {paceLast=current;paceCredit=1;}
    else {paceCredit=Math.min(maxGraphicsCredit,paceCredit+Math.max(0,current-paceLast)*graphicsStatementsPerSecond/1000);paceLast=current;}
    const count=Math.floor(paceCredit);paceCredit-=count;return count;
  }
  const beepYield=Symbol('cooperative BEEP wait');
  machine=createMachine({...host,dialect:'msx',writeChar(value){if(running)host.writeChar?.(value);},beep(event){
    host.beep?.(event);
    beepUntil=now()+event.duration*1000;
    // BEEP is a complete BASIC statement; unwind the current slice so no
    // following statement runs before the sound has finished.
    throw beepYield;
  },pollEvents(){
    const pending=[...(host.pollEvents?.()??[])];
    const current=now();
    if(current>=nextFrame) {
      // One hardware collision latch is observed per frame. Missed frames are
      // coalesced rather than replayed in a burst after a suspended browser tab.
      nextFrame=current+1000/frameRate;
      machine.state.msxInterval?.advance(1);
      machine.state.msxTime?.advance(1);
      const video=machine.state.msxVideo;
      if((machine.state.screenMode===1 || machine.state.screenMode===2) && (video.register(1)&0x20)) {
        // BIOS samples status at the frame interrupt, replacing STATFL.
        const status=video.frameStatus();machine.state.MEM[0xf3e7]=status;
        if(machine.state.msxEvents.watching('sprite') && (status&0x20)) pending.push({kind:'sprite',index:0});
      }
    }
    return pending;
  }});
  machine.initialize(); machine.clearOutput(); running=true;
  if(lines.length===1 && !/^\s*\d/.test(lines[0])) {
    try { const complete=machine.processLine(lines[0],{maxStatements:sliceSize??1000}); if(complete!==false&&!machine.hasPendingStatement?.())return decodeOutput(machine.getOutput()); }
    catch(error) { if(error!==beepYield)throw error; }
  } else { machine.loadText(lines.join('\n')); machine.prepareRun(); }
  for(;;) {
    if(signal?.aborted) throw stopped();
    if(beepUntil!==null) {
      while(now()<beepUntil) {
        if(signal?.aborted) throw stopped();
        await yieldOrAbort();
      }
      beepUntil=null;
      if(signal?.aborted) throw stopped();
    }
    const budget=nextBudget();
    if(!budget) { await yieldOrAbort(); continue; }
    try { if(machine.runSlice(budget)) break; }
    catch(error) { if(error!==beepYield)throw error; continue; }
    await yieldOrAbort();
  }
  return decodeOutput(machine.getOutput());
}
