import {labelTitle,labelDescription} from './labelText';
import type {ResearchRow} from './research';
import type {Label,Snapshot} from './types';
import {symbolizeInstruction} from './library';
import {dosFunctions,dosReferenceSource} from './dosReference';
export interface Annotation {target?:boolean;title?:string;labelType?:string;id:string;name:string;description:string;source:string;detail?:string;origin:'project'|'reference'}
function annotationPriority(entry:Annotation){
 const type=entry.labelType;
 if(type==='AREA')return 0;
 if(type==='PROC')return 1;
 if(type&&/^(DATA(?: |$)|SCREEN$|MUSIC$)/.test(type))return 2;
 if(type==='COMMENT')return 5;
 return entry.origin==='project'?3:4;
}
function ordered(entries:Annotation[]){return entries.sort((a,b)=>annotationPriority(a)-annotationPriority(b));}
export function resolveAnnotations(row:ResearchRow,rows:ResearchRow[],options:{hideRangeComments?:boolean;dos?:boolean;snapshot?:Snapshot;labels?:Label[]}={}):Annotation[]{
 const result:Annotation[]=[];
 for(const label of row.labels){
  if(options.hideRangeComments&&label.type.toUpperCase()==='COMMENT'&&label.end>label.address&&!['action','group'].includes(label.aiRole||''))continue;
  const showName=label.type!=='COMMENT'&&(label.address!==row.address||label.type==='AREA');
  if(showName||label.comment)result.push({id:label.id,labelType:label.type.toUpperCase(),name:showName?label.name:'',title:labelTitle(label),description:labelDescription(label),source:'Метки проекта',origin:'project',detail:`${label.type} · $${label.address.toString(16)}–$${label.end.toString(16)}`});
 }
 if(row.kind!=='code')return ordered(result);
 const immediate=/^(?:LD (?:[ABCDEHL]|IX[HL]|IY[HL]|\(HL\)|\(I[XY][+-][0-9A-F]{2}\)),|(?:ADD|ADC|SBC) A,|(?:SUB|AND|OR|XOR|CP) )\$?([0-9A-F]{2})$/.exec(row.text);
 if(immediate){
  const value=parseInt(immediate[1],16);
  if(value>=0x20&&value<=0x7e){
   const character=String.fromCharCode(value).replaceAll('\\','\\\\').replaceAll("'","\\'");
   result.push({id:'ascii-immediate',name:'',description:"'"+character+"'",source:'ASCII',origin:'reference',detail:'$'+immediate[1]+' · печатный символ ASCII'});
  }
 }
  const symbol=symbolizeInstruction(row,options.labels||[],options.snapshot);
  if(symbol&&symbol.source==='Project'&&'label' in symbol&&symbol.label&&row.target!==undefined&&/^(CALL|RST|JP|JR|DJNZ)\b/.test(row.text)){
   const title=labelTitle(symbol.label).trim();
   if(title)result.push({id:'target:'+symbol.label.id,target:true,name:'',title,description:labelDescription(symbol.label),source:'Метки проекта',origin:'project'});
  }
 if(options.dos&&/^CALL (?:\$)?0005$/.test(row.text)){
  const previous=rows[rows.indexOf(row)-1];
  const value=previous?.kind==='code'&&previous.address+previous.size===row.address&&previous.bytes.length===2&&previous.bytes[0]===14?previous.bytes[1]:undefined;
  const entry=value===undefined?undefined:dosFunctions[value];
  result.push({id:'dos:'+(value??'entry'),name:entry?'BDOS · '+entry.name:'BDOS',description:entry?.description||'Вызов MSX-DOS; номер функции в C',source:dosReferenceSource,origin:'reference',detail:value===undefined?'Номер функции статически не определён':`C=$${value.toString(16).toUpperCase().padStart(2,'0')} по предыдущей LD C; путь исполнения не проверен`});
 }else{
  if(symbol&&symbol.source!=='Project')result.push({id:'reference:'+symbol.address+':'+symbol.name,name:symbol.name,description:symbol.description.trim(),source:symbol.source,origin:'reference'});
 }
 return ordered(result);
}
