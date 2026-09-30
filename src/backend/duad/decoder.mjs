import {decodeBase,hexLiteral} from './base.mjs';
import {decodeCB,decodeED} from './cb-ed.mjs';
import {decodeIndexed} from './indexed.mjs';
function decodeFrom(readByte,address,options={}){
 let reads=0;const read=()=>{const value=readByte(reads++);if(!Number.isInteger(value)||value<0||value>255)throw new RangeError('Instruction needs more input bytes');return value;};
 const formatAddress=options.formatAddress??((value)=>{
  const name=options.symbols instanceof Map?options.symbols.get(value):options.symbols?.[value];
  return name??hexLiteral(value,4);
 });
 const opcode=read();const ctx={read,address:address&65535,prefix:opcode,options,formatAddress,formatByte:options.formatByte};
 const decoded=opcode===0xcb?decodeCB(ctx):opcode===0xed?decodeED(ctx):opcode===0xdd||opcode===0xfd?decodeIndexed(opcode,ctx):decodeBase(opcode,ctx);
 return {...decoded,originalCursor:decoded.originalCursor??((address+decoded.length)&65535),address:address&65535,bytes:Array.from({length:decoded.length},(_,i)=>readByte(i)),nextAddress:(address+decoded.length)&65535,inspectedBytes:reads};
}
/** Decode one complete byte sequence in DUAD's dialect, preserving its quirks. */
export function decodeDuad(bytes,{address=0,...options}={}){
 return decodeFrom(i=>bytes[i],address,options);
}
/** Exact 64 KiB memory form. Offset changes where bytes are read, not displayed addresses. */
export function decodeDuadAt(memory,address,{offset=0,...options}={}){
 if(memory.length!==65536)throw new RangeError('Expected a 65536-byte CPU memory image');
 return decodeFrom(i=>memory[(address+offset+i)&65535],address,options);
}
/** Linear instruction listing; unsupported prefixes advance one byte as in DUAD. */
export function decodeDuadRange(memory,start,end,{limit=65536,...options}={}){
 if(start<0||end>65535||start>end||!Number.isInteger(start)||!Number.isInteger(end))throw new RangeError('Expected an inclusive ascending address range');
 const rows=[];for(let address=start;address<=end&&rows.length<limit;){const row=decodeDuadAt(memory,address,options);rows.push(row);const next=address+row.length;if(next>65535)break;address=next;}
 return rows;
}
