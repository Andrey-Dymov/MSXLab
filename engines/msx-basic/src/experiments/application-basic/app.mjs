import { decodeBasicText, loadCrazyJump, runApplicationBasicAsync } from './runtime.mjs';
import { inspectTokenizedProgramForDisplay } from './tokenized-program.mjs';
import { createScreenBuffer } from './screen-buffer.mjs';
import { createBrowserAudio } from './browser-audio.mjs';
import { createBrowserFiles } from './browser-files.mjs';
import { createVirtualPrinter } from './virtual-printer.mjs';
import { encodeMsxText } from './msx-encoding.mjs';
import { createCharset } from './charset.mjs';
import { loadLocalRomFont, addCyrillicFallback } from './local-rom-font.mjs';
import { rasterText, textCursorForDisplay } from './text-raster.mjs';
import { isStopEventKey } from './stop-key.mjs';
import { createGamepadTriggerEvents, gamepadStick, gamepadTrigger } from './gamepad-input.mjs';

const audio = createBrowserAudio();
const source = document.querySelector('#program');
const screen = document.querySelector('#screen');
const textScreen = document.querySelector('#text-screen');
const graphics = document.querySelector('#graphics');
const runError = document.querySelector('#run-error');
const file = document.querySelector('#file');
const runButton = document.querySelector('#run');
for (const element of [screen, graphics]) {
  element.tabIndex = 0;
  element.addEventListener('click', () => element.focus());
}
const disk = createBrowserFiles();
const printer = createVirtualPrinter();
const printerOutput = document.querySelector('#printer-output');
const palette = ['#000000','#000000','#40b74a','#75cf7e','#5956d7','#8077ef','#b85f51','#66dbee','#d9665a','#fd8a7e','#ccc360','#ded088','#3ba142','#b667b4','#cccccc','#ffffff'];
let display = createScreenBuffer();
const fallbackCharset = createCharset();
const characterPatternsReady = loadLocalRomFont().then(rom => {
  if (!rom) return null;
  const merged = addCyrillicFallback(rom.bytes, fallbackCharset.bytes(), rom.source);
  fallbackCharset.setTable(merged); scheduleText();
  return merged;
});
let textVideo = null, textMode = 0, textWidth = 40, textFg = 15, textBg = 4, textFramePending = false, textCursorVisible = false;
const rgb = value => [1,3,5].map(offset => parseInt(palette[value].slice(offset, offset + 2), 16));
function drawText() {
  textFramePending = false;
  if (screen.hidden) return;
  const frame = rasterText({rows: display.rows(), columns: textWidth, mode: textMode,
    readPattern: (code, row) => textVideo?.textPatternByte ? textVideo.textPatternByte(code, row) : fallbackCharset.read(code, row),
    foreground: rgb(textFg), background: rgb(textBg), cursor: textCursorForDisplay({running: !!controller, focused: document.activeElement === screen, visible: textCursorVisible, cursor: display.cursor()})});
  if(textMode===1 && textVideo?.spritePixels && frame.width===256 && frame.height===192) {
    const sprites=textVideo.spritePixels();
    for(let i=0;i<sprites.length;i++) if(sprites[i]!==255) {
      const color=rgb(sprites[i]),p=i*4;
      frame.pixels[p]=color[0];frame.pixels[p+1]=color[1];frame.pixels[p+2]=color[2];frame.pixels[p+3]=255;
    }
  }
  if (textScreen.width !== frame.width) textScreen.width = frame.width;
  if (textScreen.height !== frame.height) textScreen.height = frame.height;
  const context = textScreen.getContext('2d');
  context.putImageData(new ImageData(frame.pixels, frame.width, frame.height), 0, 0);
  screen.textContent = display.text();
}
function scheduleText() { if (!textFramePending) { textFramePending = true; requestAnimationFrame(drawText); } }
function showTextMessage(message) { display.clear(); for (const char of message) { try { display.write(encodeMsxText(char)[0]); } catch { display.write(63); } } scheduleText(); }
screen.addEventListener('focus', scheduleText); screen.addEventListener('blur', scheduleText);
showTextMessage('Готово');
let printerRefreshPending=false;
function renderPrinter() {
  printerRefreshPending=false;
  printerOutput.replaceChildren(...printer.entries().map(block=>{
    if(block.type==='image') { const image=document.createElement('img');image.src=block.url;image.alt='Снимок экрана';return image; }
    const text=document.createElement('pre');text.textContent=block.text;return text;
  }));
}
function schedulePrinter() { if(!printerRefreshPending){printerRefreshPending=true;requestAnimationFrame(renderPrinter);} }
document.querySelector('#printer-clear').addEventListener('click',()=>{printer.clear();renderPrinter();});
document.querySelector('#printer-download').addEventListener('click',()=>{
  const file=printer.download(),url=URL.createObjectURL(new Blob([file.content],{type:file.type}));
  const link=document.createElement('a');link.href=url;link.download=file.name;link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
});
const dataFiles = document.querySelector('#data-files');
const dataStatus = document.querySelector('#data-status');
function refreshFiles() {
  const selected = dataFiles.value;
  dataFiles.replaceChildren(...disk.listFiles().map(name => new Option(name, name)));
  if ([...dataFiles.options].some(option => option.value === selected)) dataFiles.value = selected;
  document.querySelector('#data-download').disabled = !dataFiles.options.length;
}
refreshFiles();
if (!disk.persistent) dataStatus.textContent = 'Файлы сохраняются только до закрытия страницы';
document.querySelector('#data-import').addEventListener('change', async event => {
  const selected = event.target.files?.[0]; if (!selected) return;
  try {
    if (selected.size > 1024 * 1024) throw new Error('Файл превышает 1 МБ');
    const bytes = new Uint8Array(await selected.arrayBuffer());
    disk.importTextFile(selected.name, bytes);
    refreshFiles(); dataFiles.value = selected.name.toUpperCase(); dataStatus.textContent = 'Файл импортирован';
  } catch (error) { dataStatus.textContent = error.message; }
  finally { event.target.value = ''; }
});
document.querySelector('#data-download').addEventListener('click', () => {
  const name = dataFiles.value, contents = disk.exportFile(name); if (contents === null) return;
  const url = URL.createObjectURL(new Blob([contents], {type:'application/octet-stream'}));
  const link = document.createElement('a'); link.href = url; link.download = name; link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
});
let controller = null;
runButton.addEventListener('click', async () => {
  if (controller) { controller.abort(); return; }
  controller = new AbortController(); runButton.textContent = '■ Остановить';
  const pressed = new Set(), directions = new Set(), pending = [], keys = [];
  const functionKeys=Array.from({length:10},()=>new Uint8Array());
  const triggerIndex = event => ({Space:0,KeyZ:1,KeyN:2,KeyX:3,KeyM:4})[event.code];
  const keydown = event => {
    const target=event.target;
    if(target instanceof HTMLElement && (target.isContentEditable || target.matches('input,textarea,select'))) return;
    if(event.metaKey || event.altKey) return;
    if (['ArrowUp','ArrowDown','ArrowLeft','ArrowRight'].includes(event.key)) directions.add(event.key);
    if (isStopEventKey(event)) { pending.push({kind:'stop'}); event.preventDefault(); return; }
    if (event.ctrlKey && (event.key === 'Escape' || event.key === 'Pause')) { event.preventDefault(); return; }
    const functionMatch=/^F([1-5])$/.exec(event.code);
    if(functionMatch) {
      const index=Number(functionMatch[1])-1+(event.shiftKey?5:0);
      if(!event.repeat)pending.push({kind:'key',index});
      for(const byte of functionKeys[index])if(keys.length<40)keys.push(byte);
      event.preventDefault();return;
    }
    let key;
    if (event.key.length===1) { try { key=encodeMsxText(event.key)[0]; } catch { return; } }
    else key=({Enter:13,Backspace:8,Tab:9,Escape:27,ArrowRight:28,ArrowLeft:29,ArrowUp:30,ArrowDown:31,Delete:127})[event.key];
    if(event.ctrlKey && /^[a-z]$/i.test(event.key)) key=event.key.toUpperCase().charCodeAt(0)-64;
    if(key!==undefined) { if(keys.length<40)keys.push(key); event.preventDefault(); }
    const i=triggerIndex(event); if(i===undefined || event.repeat||pressed.has(i))return; pressed.add(i);pending.push({kind:'strig',index:i});event.preventDefault();
  };
  const keyup = event => { directions.delete(event.key); const i=triggerIndex(event); if(i!==undefined)pressed.delete(i); };
  const releaseKeys = () => { pressed.clear(); directions.clear(); };
  window.addEventListener('keydown',keydown); window.addEventListener('keyup',keyup);
  window.addEventListener('blur',releaseKeys);
  audio.stop();
  display.clear(); display.setWidth(40); textMode=0; textWidth=40; textVideo=null; textFg=15; textBg=4; textCursorVisible=false;
  screen.style.color = ''; screen.style.backgroundColor = '';
  screen.hidden = false; graphics.hidden = true; runError.hidden = true;
  screen.focus();
  let video = null, framePending = false, basicError = false;
  const gamepadEvents=createGamepadTriggerEvents(globalThis.navigator);
  try {
    const draw = () => {
      framePending = false; if (!video || graphics.hidden) return;
      const context=graphics.getContext('2d'), frame=context.createImageData(256,192), pixels=video.pixels();
      for(let i=0;i<pixels.length;i++) { const rgb=palette[pixels[i]]; const p=i*4; frame.data[p]=parseInt(rgb.slice(1,3),16); frame.data[p+1]=parseInt(rgb.slice(3,5),16); frame.data[p+2]=parseInt(rgb.slice(5,7),16); frame.data[p+3]=255; }
      context.putImageData(frame,0,0);
    };
    const scheduleDraw = () => { if (!framePending) { framePending=true; requestAnimationFrame(draw); } };
    const characterPatterns = await characterPatternsReady;
    const result = await runApplicationBasicAsync(source.value, {
      ...(characterPatterns ? { characterPatterns } : {}),
      openChannel: disk.openChannel,
      diskPathError: disk.diskPathError,
      listFiles: disk.listFiles,
      renameFile: disk.renameFile,
      copyFile: disk.copyFile,
      deleteFile: disk.deleteFile,
      readFile: disk.readFile,
      writeFile: disk.writeFile,
      writeBinaryFile: disk.writeBinaryFile,
      readProgramFile: disk.readProgramFile,
      writeProgramFile: disk.writeProgramFile,
      writePrinter(byte) { printer.write(byte); document.querySelector('#printer').open=true; schedulePrinter(); },
      printScreen(snapshot) {
        if(snapshot.mode===2) {
          const image=document.createElement('canvas');image.width=snapshot.width;image.height=snapshot.height;
          const context=image.getContext('2d'), data=context.createImageData(image.width,image.height);
          for(let i=0;i<snapshot.pixels.length;i++){const rgb=palette[snapshot.pixels[i]],p=i*4;data.data[p]=parseInt(rgb.slice(1,3),16);data.data[p+1]=parseInt(rgb.slice(3,5),16);data.data[p+2]=parseInt(rgb.slice(5,7),16);data.data[p+3]=255;}
          context.putImageData(data,0,0);printer.addImage(image.toDataURL('image/png'));
        } else printer.addText(display.text()+'\n');
        document.querySelector('#printer').open=true; schedulePrinter();
      },
      readTrigger(index) { return pressed.has(index) || gamepadTrigger(globalThis.navigator,index); },
      setFunctionKey(index,value) { functionKeys[index]=value.slice(); },
      readStick(index) {
        if(index!==0)return gamepadStick(globalThis.navigator,index);
        const x=Number(directions.has('ArrowRight'))-Number(directions.has('ArrowLeft'));
        const y=Number(directions.has('ArrowDown'))-Number(directions.has('ArrowUp'));
        return ({'0,0':0,'0,-1':1,'1,-1':2,'1,0':3,'1,1':4,'0,1':5,'-1,1':6,'-1,0':7,'-1,-1':8})[`${x},${y}`];
      },
      readChar() { return keys.length ? keys.shift() : -1; },
      pollEvents() { return [...pending.splice(0),...gamepadEvents()]; },
      setTextBuffer(buffer) { display=buffer; scheduleText(); },
      setScreenMode(mode, device) { video=device; textVideo=device; textMode=mode; const hadFocus=document.activeElement===screen || document.activeElement===graphics; graphics.hidden=mode!==2; screen.hidden=mode===2; if(hadFocus) (mode===2?graphics:screen).focus(); if(mode===2)scheduleDraw(); else scheduleText(); },
      setTextWidth(columns) { textWidth=columns; display.setWidth(columns); scheduleText(); },
      videoChanged(device) { if(device) textVideo=device; if(graphics.hidden)scheduleText(); else scheduleDraw(); },
      beep(event) { audio.beep(event); },
      playMusic(events) { audio.play(events); },
      reportError(info) { basicError=true; runError.textContent=(info?.message ?? 'Ошибка BASIC') + (info?.line == null ? '' : ` — строка ${info.line}`); runError.hidden=false; },
      setColors(foreground, background) { textFg=foreground; textBg=background; scheduleText(); },
      writeChar() { scheduleText(); },
      clearScreen() { scheduleText(); },
      locate() { scheduleText(); },
      setCursorVisible(visible) { textCursorVisible=visible; scheduleText(); },
      readLine() {
        const prompt = display.text().split('\n').at(-1)?.trim() || 'Введите данные';
        const value = window.prompt(prompt);
        if (value === null) throw new Error('Ввод отменён');
        for (const byte of encodeMsxText(`${value}\r\n`)) display.write(byte);
        scheduleText();
        return value;
      },
    }, { signal: controller.signal, yieldControl: () => new Promise(resolve => requestAnimationFrame(resolve)) });
    if (!display.text()) showTextMessage(result || 'Готово'); else scheduleText();
    if (basicError) runError.hidden=false;
  } catch (error) {
    if(error.name==='AbortError') { audio.stop(); if(graphics.hidden && !display.text())showTextMessage('Остановлено'); }
    else if(graphics.hidden) showTextMessage(`Ошибка: ${error.message}`);
    else { runError.textContent = `Ошибка: ${error.message}`; runError.hidden = false; }
  } finally {
    window.removeEventListener('keydown',keydown); window.removeEventListener('keyup',keyup); window.removeEventListener('blur',releaseKeys);
    screen.textContent = display.text();
    controller=null; runButton.textContent='▶ Запустить';
    refreshFiles();
  }
});

file.addEventListener('change', async () => {
  const selected = file.files?.[0];
  if (!selected) return;
  try {
    if (selected.size > 1024 * 1024) throw new RangeError('Файл превышает 1 МБ.');
    if (controller) throw new Error('Сначала остановите программу');
    const bytes = new Uint8Array(await selected.arrayBuffer());
    let text, inspection = false;
    try { text = decodeBasicText(bytes); }
    catch (error) {
      if (bytes[0] !== 0xff || !/Unsupported double-precision numeric token \$1f/.test(error.message)) throw error;
      text = inspectTokenizedProgramForDisplay(bytes).source;
      inspection = true;
    }
    source.value = text;
    source.readOnly = inspection;
    runButton.disabled = inspection;
    showTextMessage(inspection ? 'Только просмотр: двойная точность не поддерживается' : 'Файл открыт');
  } catch (error) { showTextMessage(`Не удалось открыть: ${error.message}`); }
  finally { file.value = ''; }
});

document.querySelector('#example').addEventListener('click', async () => {
  try { source.value = await loadCrazyJump(); source.readOnly = false; runButton.disabled = false; showTextMessage('Пример CrazyJump открыт'); }
  catch (error) { showTextMessage(`Не удалось открыть пример: ${error.message}`); }
});
