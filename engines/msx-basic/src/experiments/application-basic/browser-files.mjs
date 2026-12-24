import { decodeMsxText, encodeMsxText } from './msx-encoding.mjs';
// A small private disk for BASIC programs. Browser localStorage is used when
// available; unavailable or blocked storage falls back to this session only.
export function createBrowserFiles(storage) {
  const memory = new Map(), encodings = new Map(), prefix = 'application-basic:file:', encodingPrefix = 'application-basic:encoding:';
  let persistent = false;
  try {
    storage ??= globalThis.localStorage;
    const probe = `${prefix}__probe__`;
    if (storage && storage.getItem(probe) === null) {
      storage.setItem(probe, ''); storage.removeItem(probe); persistent = true;
    }
  } catch { storage = null; }
  const key = name => prefix + String(name).trim().toUpperCase();
  const encodingKey = name => encodingPrefix + String(name).trim().toUpperCase();
  const getEncoding = name => persistent ? storage.getItem(encodingKey(name)) : encodings.get(encodingKey(name)) ?? null;
  const setEncoding = (name, value) => {
    if (persistent) { if (value) storage.setItem(encodingKey(name), value); else storage.removeItem(encodingKey(name)); }
    else if (value) encodings.set(encodingKey(name), value); else encodings.delete(encodingKey(name));
  };
  const get = name => persistent ? storage.getItem(key(name)) : memory.get(key(name)) ?? null;
  const set = (name, value) => {
    try { if (persistent) storage.setItem(key(name), value); else memory.set(key(name), value); return true; }
    catch { return false; }
  };
  function readFile(name) { try { return get(name); } catch { return null; } }
  function writeFile(name, value) { return set(name, String(value)); }
  // Binary bytes use the existing one-character-per-byte representation.
  // Clear a previous text-encoding marker before writing, otherwise exportFile
  // would incorrectly transcode a replacement binary as UTF-8.
  function writeBinaryFile(name, bytes) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError('Ожидался двоичный файл');
    const target=programName(name);if(!target)return false;
    let text='';for(let i=0;i<bytes.length;i+=4096)text+=String.fromCharCode(...bytes.subarray(i,i+4096));
    let previousEncoding;
    try { previousEncoding=getEncoding(target); setEncoding(target,null); }
    catch { return false; }
    if(set(target,text))return true;
    try { setEncoding(target,previousEncoding); } catch { /* storage unavailable */ }
    return false;
  }
  function importFile(name, value, {overwrite = false} = {}) {
    let text=value;
    if(typeof value!=='string') { text=''; for(let i=0;i<value.length;i+=4096)text+=String.fromCharCode(...value.subarray(i,i+4096)); }
    // Store one character per byte: neither UTF-8 conversion nor line-ending
    // normalization is allowed for files used by BASIC.
    if (!name || /[^\x00-\xff]/.test(text)) throw new Error('Файл содержит неподдерживаемые символы');
    if (!overwrite && readFile(name) !== null) throw new Error('Файл с таким именем уже существует');
    if (!writeFile(name, text)) throw new Error('Не удалось сохранить файл');
    setEncoding(name, null);
  }
  function importTextFile(name, bytes, options = {}) {
    if (!(bytes instanceof Uint8Array)) throw new TypeError('Ожидался текстовый файл');
    let imported = bytes, encoding = null;
    if (bytes.some(byte => byte >= 128)) {
      let text;
      try { text = new TextDecoder('utf-8', { fatal: true }).decode(bytes); } catch { /* Existing MSX bytes. */ }
      if (text !== undefined) {
        imported = encodeMsxText(text);
        encoding = bytes[0] === 0xef && bytes[1] === 0xbb && bytes[2] === 0xbf ? 'utf8-bom' : 'utf8';
      }
    }
    importFile(name, imported, options);
    setEncoding(name, encoding);
  }
  function exportFile(name) {
    const text = readFile(name);
    if (text === null) return null;
    const bytes = Uint8Array.from(text, ch => ch.charCodeAt(0)), encoding = getEncoding(name);
    if (!encoding) return bytes;
    const utf8 = new TextEncoder().encode(decodeMsxText(bytes));
    if (encoding !== 'utf8-bom') return utf8;
    const result = new Uint8Array(utf8.length + 3); result.set([0xef, 0xbb, 0xbf]); result.set(utf8, 3); return result;
  }
  function listFiles() {
    const keys = persistent ? Array.from({length:storage.length},(_,i)=>storage.key(i)) : [...memory.keys()];
    return keys.filter(k=>k?.startsWith(prefix)).map(k=>k.slice(prefix.length)).sort();
  }
  function programName(name) {
    const requested=String(name).trim();
    if(/^A:/i.test(requested) && readFile(requested)===null)return requested.slice(2)||null;
    return requested;
  }
  function diskPathError(name) {
    const path=String(name).trim();
    if(/^(?!A:)[A-Z]:/i.test(path))return 'invalid_drive';
    if(!path || /^A:$/i.test(path))return 'invalid_name';
    return null;
  }
  function readProgramFile(name) { const target=programName(name);return target===null?null:readFile(target); }
  function writeProgramFile(name,value) { const target=programName(name);return target===null?false:writeFile(target,value); }
  function renameFile(oldName,newName) {
    const source=programName(oldName),target=programName(newName);
    if(/^(?!A:)[A-Z]:/i.test(source??'') || /^(?!A:)[A-Z]:/i.test(target??''))return 'invalid_drive';
    if(!source || !target || /[*?]/.test(source+target))return 'invalid_name';
    try {
      const value=readFile(source);if(value===null)return 'not_found';
      if(readFile(target)!==null)return 'exists';
      const encoding=getEncoding(source);
      if(!set(target,value))return 'io_error';
      try { setEncoding(target,encoding); }
      catch { if(persistent)storage.removeItem(key(target));else memory.delete(key(target));return 'io_error'; }
      if(persistent)storage.removeItem(key(source));else memory.delete(key(source));
      setEncoding(source,null);return 'ok';
    } catch { return 'io_error'; }
  }
  function copyFile(oldName,newName) {
    const source=programName(oldName),target=programName(newName);
    if(/^(?!A:)[A-Z]:/i.test(source??'') || /^(?!A:)[A-Z]:/i.test(target??''))return 'invalid_drive';
    if(!source || !target || /[*?]/.test(source+target))return 'invalid_name';
    try {
      const value=readFile(source);if(value===null)return 'not_found';
      if(readFile(target)!==null)return 'exists';
      const encoding=getEncoding(source);
      if(!set(target,value))return 'io_error';
      try { setEncoding(target,encoding); }
      catch { if(persistent)storage.removeItem(key(target));else memory.delete(key(target));return 'io_error'; }
      return 'ok';
    } catch { return 'io_error'; }
  }
  function deleteFile(pattern, {isOpen=()=>false}={}) {
    let mask=String(pattern).trim().toUpperCase();
    if(/^(?!A:)[A-Z]:/.test(mask))return 'invalid_drive';
    if(!mask || /[\/\\]/.test(mask))return 'invalid_name';
    if(mask.startsWith('A:') && (/[\*?]/.test(mask)||readFile(mask)===null))mask=mask.slice(2);
    if(mask==='*.*')mask='*'; // MSX-DOS: every file, including names with no extension.
    if(!mask)return 'invalid_name';
    const matcher=new RegExp('^'+[...mask].map(c=>c==='*'?'.*':c==='?'?'.':c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$','i');
    try {
      const names=listFiles().filter(name=>matcher.test(name));
      if(!names.length)return 'not_found';
      if(names.some(isOpen))return 'open';
      for(const name of names) { if(persistent)storage.removeItem(key(name));else memory.delete(key(name));setEncoding(name,null); }
      return 'ok';
    } catch { return 'io_error'; }
  }
  function openChannel(name, mode) {
    // Keep an existing literal A: key accessible. Otherwise A: addresses the
    // same virtual file as the unprefixed name; never overwrite a legacy key.
    const target=programName(name);if(target===null)return null;
    let text=readFile(target), position=0;
    if(mode==='random') {
      if(text===null){text='';if(!writeFile(target,text))return null;}
      return {
        read(){const current=readFile(target);return current!==null&&position<current.length?current.charCodeAt(position++):-1;},
        write(byte){const current=readFile(target);if(current===null||position-current.length>16*1024*1024)return false;const padded=position>current.length?current+'\0'.repeat(position-current.length):current;const next=padded.slice(0,position)+String.fromCharCode(byte&255)+padded.slice(position+1);if(!writeFile(target,next))return false;position++;return true;},
        writeBytes(bytes){
          if(!(bytes instanceof Uint8Array))throw new TypeError('Ожидались байты записи');
          const current=readFile(target);if(current===null||position-current.length>16*1024*1024)return false;
          const padded=position>current.length?current+'\0'.repeat(position-current.length):current;
          let data='';for(let i=0;i<bytes.length;i+=4096)data+=String.fromCharCode(...bytes.subarray(i,i+4096));
          const next=padded.slice(0,position)+data+padded.slice(position+bytes.length);
          if(!writeFile(target,next))return false;position+=bytes.length;return true;
        },
        seek(offset){if(!Number.isSafeInteger(offset)||offset<0)return false;position=offset;return true;},
        size(){const current=readFile(target);return current===null?undefined:current.length;},close(){},
      };
    }
    if ((mode==='rb'||mode==='ab') && text===null) return null;
    if(mode==='wb') { text=''; if(!writeFile(target,text))return null; }
    if(mode==='ab') position=text.length;
    if(!['rb','wb','ab'].includes(mode))return null;
    // Sequential APPEND starts at the first DOS EOF marker. Each written
    // byte moves that marker one position, replacing bytes it passes while
    // preserving the remaining tail (as observed with the MSX1 PAL disk).
    let appendPosition=mode==='ab'?text.indexOf('\x1a'):-1;
    if(mode==='ab' && appendPosition<0)appendPosition=text.length;
    return {
      read() { return position < text.length ? text.charCodeAt(position++) : -1; },
      size() { return text.length; },
      write(byte) {
        const char=String.fromCharCode(byte&255);
        const next=mode==='ab'?text.slice(0,appendPosition)+char+'\x1a'+text.slice(appendPosition+2):text+char;
        if(!writeFile(target,next))return false;text=next;if(mode==='ab')appendPosition++;return true;
      },
      close() {},
    };
  }
  return {persistent,readFile,writeFile,writeBinaryFile,readProgramFile,writeProgramFile,diskPathError,importFile,importTextFile,exportFile,listFiles,renameFile,copyFile,deleteFile,openChannel};
}
