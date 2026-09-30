import {Box,Braces,Database,Binary,Hash,Type,Image,Monitor,Music,Tag,MessageSquare,Layers,FileCode} from 'lucide-react';
import {labelTypeCaption} from '../backend/research';
const icons={PROC:Braces,AREA:Layers,LABEL:Tag,COMMENT:MessageSquare,DATA:Database,'DATA DB':Binary,'DATA DW':Box,'DATA MSG':Type,'DATA DEC1':Hash,'DATA DEC2':Hash,'DATA SCR0':Type,'DATA SCR1':Type,'DATA SCR80':Type,'DATA BM1':Image,'DATA BM2':Image,'DATA BM2X':Image,'DATA BM4':Image,'DATA MSXHEADER':FileCode,SCREEN:Monitor,MUSIC:Music};
const colors:Record<string,string>={PROC:'#8b929b',AREA:'#c99c25',LABEL:'#568fc4',COMMENT:'#a0a5ad',DATA:'#40998a','DATA DB':'#2c9e8f','DATA DW':'#328eaa','DATA MSG':'#9180c7','DATA DEC1':'#5ca374','DATA DEC2':'#3a8861','DATA SCR0':'#9877b9','DATA SCR1':'#b674ae','DATA SCR80':'#7a76bd','DATA BM1':'#c68b52','DATA BM2':'#bf7651','DATA BM2X':'#b86b77','DATA BM4':'#c16498','DATA MSXHEADER':'#718db1',SCREEN:'#c27b45',MUSIC:'#b572ac'};
export function LabelTypeIcon({type}:{type:string}){
 const Icon=icons[type as keyof typeof icons]||Tag;
 return <span className={'label-type-icon '+(type==='PROC'?'label-type-procedure':type==='AREA'?'label-type-area':'')} style={{color:colors[type]||'#8b929b'}} title={labelTypeCaption(type)} aria-label={labelTypeCaption(type)}><Icon size={17} aria-hidden="true"/>{type==='DATA DEC2'&&<small>2</small>}{/^DATA (SCR|BM)/.test(type)&&<small>{type.replace('DATA ','')}</small>}</span>;
}
