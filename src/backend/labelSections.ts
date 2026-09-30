import {library} from './library';
import type {SymbolEntry} from './library';
import type {Label,Snapshot} from './types';
export const labelSections=[
 {id:'bios',name:'BIOS'}, {id:'basic',name:'BASIC'},
 {id:'disk',name:'Дисковая система'}, {id:'program',name:'Программа'},
 {id:'system',name:'Системные переменные'}, {id:'hardware',name:'Аппаратные порты'},
 {id:'other',name:'Прочее'}
] as const;
export type LabelSection=typeof labelSections[number]['id'];
export function librarySection(entry:SymbolEntry):LabelSection{
 if(entry.space==='io')return 'hardware';
 if(entry.scope==='bios')return entry.address<0x4000?'bios':'basic';
 if(entry.scope==='workspace')return 'system';
 return 'other';
}
export function labelSection(label:Label,snapshot?:Pick<Snapshot,'pages'|'memorySlots'>|null):LabelSection{
 // File offsets belong to the researched program, not to the currently mapped ROM.
 if(label.space==='rom')return 'program';
 if(label.space!=='cpu')return 'other';
 const column=label.memoryScope?snapshot?.memorySlots?.columns.find(c=>c.primary===label.memoryScope!.primary&&c.secondary===label.memoryScope!.secondary):undefined;
 if(label.memoryScope&&!column)return 'other';
 const page=snapshot?.pages.find(p=>label.address>=p.start&&label.address<=p.end);
 const format=label.memoryScope?column?.format:page?.format;
 if(/disk|dos/i.test(format||''))return 'disk';
 if(/bios/i.test(format||''))return label.address<0x4000?'bios':label.address<0x8000?'basic':'other';
 if(/basic/i.test(format||''))return 'basic';
 if(column?.kind==='rom'||column?.kind==='device')return 'program';
 const system=library.some(e=>e.type==='symbol'&&e.space==='cpu'&&e.scope==='workspace'&&label.address>=e.address&&label.address<e.address+e.length);
 if((!format||/ram/i.test(format))&&system)return 'system';
 if(/ram/i.test(format||''))return 'program';
 return 'other';
}
export function groupLabels(labels:Label[],snapshot?:Pick<Snapshot,'pages'|'memorySlots'>|null){
 const grouped=new Map<LabelSection,Label[]>();
 for(const label of labels){const section=labelSection(label,snapshot);const list=grouped.get(section)||[];list.push(label);grouped.set(section,list);}
 return labelSections.flatMap(section=>{const rows=grouped.get(section.id);return rows?.length?[{...section,labels:rows.sort((a,b)=>a.address-b.address||a.end-b.end||a.name.localeCompare(b.name))}]:[];});
}
