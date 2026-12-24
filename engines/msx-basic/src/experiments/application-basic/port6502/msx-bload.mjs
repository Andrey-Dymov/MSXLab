// Limited MSX1 BLOAD ...,S support: FE binary files into 16 KiB VRAM.
// https://www.msx.org/wiki/BLOAD
// https://www.msx.org/wiki/MSX-BASIC_file_formats
// Machine-code execution and MSX2 VRAM banking are intentionally external.
export class BloadError extends Error {
  constructor(kind, message, msxErrorNumber = null) {
    super(message); this.name = 'BloadError'; this.kind = kind; this.msxErrorNumber = msxErrorNumber;
  }
}

function fileBytes(value) {
  if (value == null) throw new BloadError('file_not_found', 'Файл не найден', 53);
  if (value instanceof Uint8Array) return value;
  if (typeof value !== 'string') throw new BloadError('invalid_format', 'Ожидался двоичный файл');
  const result = new Uint8Array(value.length);
  for (let i=0;i<value.length;i++) {
    const byte=value.charCodeAt(i);
    if(byte>255)throw new BloadError('invalid_format', 'Байты файла преобразованы в текст');
    result[i]=byte;
  }
  return result;
}

// Validate the full image before modifying VRAM. Original Disk BASIC can
// continue on EOF with bytes from its disk buffer; those bytes are not
// determined by the file, so reject this case instead of inventing data.
export function parseBloadScreen(value, {offset=0, vramSize=0x4000}={}) {
  const bytes=fileBytes(value);
  if(bytes.length<7)throw new BloadError('truncated','Неполный заголовок файла BLOAD');
  if(bytes[0]!==0xfe)throw new BloadError('invalid_format','Неверный формат файла BLOAD',61);
  if(!Number.isInteger(offset) || !Number.isInteger(vramSize) || vramSize<1)throw new BloadError('invalid_offset','Недопустимое смещение BLOAD',5);
  const begin=bytes[1]|bytes[2]<<8, end=bytes[3]|bytes[4]<<8, execute=bytes[5]|bytes[6]<<8;
  if(end<begin)throw new BloadError('invalid_range','Неверный диапазон файла BLOAD');
  const length=end-begin+1, start=begin+offset, last=end+offset;
  if(start<0||last>=vramSize)throw new BloadError('outside_vram','Данные BLOAD выходят за пределы VRAM',5);
  if(bytes.length<7+length)throw new BloadError('truncated','Файл BLOAD обрезан');
  return {start,end:last,length,executionAddress:execute,data:bytes.slice(7,7+length)};
}

export function loadBloadScreen({path, mode='S', offset=0, readFile, video}) {
  if(String(mode).toUpperCase()==='R') throw new BloadError('unsupported_execution','BLOAD ,R требует эмуляции машинного кода');
  if(String(mode).toUpperCase()!=='S') throw new BloadError('unsupported_mode','Поддерживается только BLOAD ,S');
  if(typeof readFile!=='function') throw new BloadError('file_not_found','Файловый обработчик недоступен',53);
  if(typeof video?.write!=='function') throw new TypeError('Не задана видеопамять');
  const image=parseBloadScreen(readFile(path),{offset});
  for(let i=0;i<image.length;i++)video.write(image.start+i,image.data[i]);
  return {start:image.start,end:image.end,length:image.length};
}

// RAM uses the same FE header. Validate the entire file before writing; this
// model is the interpreter's flat memory and does not emulate MSX slots/ROM.
export function loadBloadRam({path, offset=0, readFile, memory}) {
  if(typeof readFile!=='function')throw new BloadError('file_not_found','Файловый обработчик недоступен',53);
  if(!(memory instanceof Uint8Array)||memory.length!==0x10000)throw new TypeError('Не задана память BASIC');
  const image=parseBloadScreen(readFile(path),{offset,vramSize:0x10000});
  memory.set(image.data,image.start);
  return {start:image.start,end:image.end,length:image.length};
}
