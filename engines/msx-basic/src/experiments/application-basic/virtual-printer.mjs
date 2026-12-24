import { decodeMsxByte } from './msx-encoding.mjs';

// Ordered virtual printout shared by text printing and screen snapshots.
export function createVirtualPrinter() {
  const blocks=[];
  function write(byte) {
    const text=decodeMsxByte(byte & 255);
    const last=blocks.at(-1);
    if(last?.type==='text') last.text+=text; else blocks.push({type:'text',text});
  }
  function addText(text) { blocks.push({type:'text',text:String(text)}); }
  function addImage(url) {
    if(!/^data:image\/png;base64,[A-Za-z0-9+/]*={0,2}$/.test(url)) throw new TypeError('Ожидалось изображение PNG');
    blocks.push({type:'image',url});
  }
  function entries() { return blocks.map(block=>({...block})); }
  function clear() { blocks.length=0; }
  function download() {
    if(!blocks.some(block=>block.type==='image')) return {name:'printer.txt',type:'text/plain;charset=utf-8',content:blocks.map(block=>block.text).join('')};
    const escape=text=>text.replaceAll('&','&amp;').replaceAll('<','&lt;').replaceAll('>','&gt;').replaceAll('"','&quot;');
    const body=blocks.map(block=>block.type==='text'?`<pre>${escape(block.text)}</pre>`:`<img src="${block.url}" alt="Снимок экрана">`).join('\n');
    return {name:'printer.html',type:'text/html;charset=utf-8',content:`<!doctype html><meta charset="utf-8"><title>Печать BASIC</title><style>pre{white-space:pre-wrap}img{max-width:100%;image-rendering:pixelated}</style>${body}`};
  }
  return {write,addText,addImage,entries,clear,download};
}
