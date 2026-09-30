import {useEffect,useState} from 'react';
import {createPortal} from 'react-dom';
import {Database} from 'lucide-react';
import {dataContext} from '../backend/data-context';
import {hex} from '../backend/disassemble';
import {t as tr} from '../i18n';
import type {Label} from '../backend/types';
export function DataTypeAnalysis({input,close,apply}:{input:ReturnType<typeof dataContext>;close:()=>void;apply:(label:Pick<Label,'name'|'type'|'address'|'end'|'title'|'description'|'comment'>)=>void}){
 const [result,setResult]=useState<Awaited<ReturnType<NonNullable<typeof window.desktop>['analyzeData']>>|null>(null),[error,setError]=useState('');
 useEffect(()=>{let live=true;window.desktop!.analyzeData({context:input.text,maxLength:input.length}).then(value=>{if(live)setResult(value);}).catch(e=>{if(live)setError(String(e));});return()=>{live=false;};},[input]);
 return createPortal(<div className="modal-shade" onWheel={e=>e.stopPropagation()}><section className="settings-dialog selection-dialog" role="dialog" aria-modal="true" aria-label={tr('Определить данные ИИ')}><h2><Database size={18}/> {tr('Определить данные ИИ')}</h2><p>${hex(input.address)}–${hex(input.end)} · {input.length} {tr('байт')} · {tr('Ссылок')}: {input.references.length} / {input.totalReferences}</p>{!result&&!error&&<p role="status">{tr('Анализ данных…')}</p>}{result&&<><p><strong>{result.type} · {result.name}</strong> · {result.length} {tr('байт')}</p><p>{result.title}</p><div className="assembly-question-answer"><div>{result.analysis}</div></div><p>{result.description}</p></>}{error&&<p role="alert">{error}</p>}<div className="panel-tools"><button disabled={!result} onClick={()=>{if(result)apply({...result,address:input.address,end:input.address+result.length-1,comment:result.description});}}>{tr('Проверить и сохранить…')}</button><button onClick={close}>{tr('Закрыть')}</button></div></section></div>,document.body);
}
