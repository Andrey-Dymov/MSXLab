import {hex} from './disassemble';
import {numberSize,readNumber,type NumberFormat,type BcdFormat} from './values';
import type {Label} from './types';
import charsets from '../data/textCharsets.json';
/** One bounded sample, read only inside the data object's declared range. */
export function graphDataPreview(cpu:number[],address:number,end:number,type='DATA',label?:Label){
 const stop=Math.min(cpu.length,end+1),format=label?.dataFormat||(type==='DATA MSG'?'ascii':type==='DATA DW'?'hex16le':type==='DATA DEC1'?'u8':type==='DATA DEC2'?'u16le':'hex');
 if(address<0||stop<=address)return '—';
 let text='';
 if(format==='ascii'){
  const profile=label?.textProfile;let start=address;
  if(profile?.format==='length8')start++;if(profile?.format==='length16')start+=2;
  const custom=Array.from(profile?.charset||'');let more=false;
  for(let i=start;i<stop;i++){const b=cpu[i];if((!profile||profile.format==='terminated')&&b===(profile?.ending??0))break;if(text.length>=32){more=true;break;}const encoding=profile?.encoding;const glyph=encoding==='custom'?custom[b-(profile?.firstCode||0)]:encoding&&encoding in charsets?(charsets as Record<string,string[]>)[encoding][b]:b>=32&&b<127?String.fromCharCode(b):b===10?'\\n':b===13?'\\r':b===9?'\\t':'·';text+=glyph||'·';}
  return '«'+text+(more?'…':'')+'»';
 }
 const numberFormat=format==='hex16le'?'u16le':format==='hex16be'?'u16be':format==='hex'?'u8':format;
 const valid=/^(?:[us](?:8|16le|16be|32le)|f32le|bcd(?:8|16le|16be|32le|32be))$/.test(numberFormat);
 const size=valid?numberSize(numberFormat as NumberFormat|BcdFormat):1,values:string[]=[];let next=address;
 for(;next+size<=stop&&values.length<(size===1?8:5);next+=size){const value=valid?readNumber(cpu,next,numberFormat as NumberFormat|BcdFormat):cpu[next];values.push(value==null?'—':Number.isNaN(value)?'?':format.startsWith('hex')||!valid?hex(value,2*size):String(value));}
 text=values.join(' ')+(next<stop?' …':'');return text.length>34?text.slice(0,33)+'…':text||'—';
}
