// RENUM commit primitive, intentionally not connected to the interpreter.
// stageRenumFromState currently always sets safeToCommit=false; reference
// coverage must be completed and reviewed before any real caller can commit.
import {TEMPST} from './state.mjs';
import {snapshotRenumProgram} from './msx-renum-snapshot.mjs';

export function commitRenumCandidate(state,candidate,{allowMissing=false}={}) {
  const {MEM,B}=state??{};
  if(!(MEM instanceof Uint8Array)||MEM.length!==65536||!B)throw new TypeError('Expected BASIC interpreter state');
  if(!candidate||candidate.safeToCommit!==true)throw new Error('RENUM: проверка ссылок не завершена');
  if(!(candidate.image instanceof Uint8Array)||!(candidate.sourceImage instanceof Uint8Array)||!(candidate.mapping instanceof Map)||!Array.isArray(candidate.blockers)||!Array.isArray(candidate.missing))throw new TypeError('Invalid RENUM candidate');
  if(candidate.blockers.length||(!allowMissing&&candidate.missing.length))throw new Error('RENUM: есть неподдержанные или отсутствующие ссылки');
  const start=B.TXTTAB,oldEnd=B.VARTAB,newEnd=start+candidate.image.length;
  if(candidate.sourceStart!==start||candidate.sourceEnd!==oldEnd||candidate.sourceImage.length!==oldEnd-start)throw new Error('RENUM: программа изменилась после подготовки');
  if((B.TXTPTR>>>8)!==2 || state.msxErrorActive || state.msxWaitPending || (B.OLDTXT>>>8)!==0)throw new Error('RENUM: активный контекст исполнения не поддерживается');
  if(state.msxErrorHandler)throw new Error('RENUM: установлен обработчик ошибок');
  if(typeof state.services?.def_has_definitions!=='function')throw new Error('RENUM: состояние DEF FN недоступно');
  if(state.services.def_has_definitions() && (newEnd!==oldEnd||typeof state.services.def_plan_renum!=='function'))throw new Error('RENUM: перенос DEF FN при изменении длины не поддерживается');
  if(state.msxEvents && (typeof state.msxEvents.hasRegisteredTargets!=='function'||state.msxEvents.hasRegisteredTargets()))throw new Error('RENUM: ссылки обработчиков событий не проверены');
  const scalarLength=B.ARYTAB-oldEnd;
  if(scalarLength<0||scalarLength%10!==0||B.STREND<B.ARYTAB||B.FRETOP>B.MEMSIZ||B.TEMPPT!==TEMPST)throw new Error('RENUM: состояние массивов или строк не поддерживается');
  if(B.STREND!==oldEnd && newEnd!==oldEnd)throw new Error('RENUM: перенос живых переменных с абсолютными адресами не поддерживается');
  const checkString=p=>{const length=MEM[p],address=MEM[p+1]|MEM[p+2]<<8;if(length&&(address+length>65536||(address<oldEnd&&address+length>start)))throw new Error('RENUM: строка ссылается на текст программы');};
  for(let p=oldEnd;p<B.ARYTAB;p+=10)if(MEM[p+1]&0x80)checkString(p+2);
  for(let p=B.ARYTAB;p<B.STREND;){const size=MEM[p+2]|MEM[p+3]<<8,dims=MEM[p+4],data=p+5+2*dims;if(size<5||p+size>B.STREND||data>p+size)throw new Error('RENUM: некорректный массив');if(MEM[p+1]&0x80){if((p+size-data)%3)throw new Error('RENUM: некорректный строковый массив');for(let q=data;q<p+size;q+=3)checkString(q);}p+=size;}
  for(let i=0;i<candidate.sourceImage.length;i++)if(MEM[start+i]!==candidate.sourceImage[i])throw new Error('RENUM: программа изменилась после подготовки');
  const reserve=state.msxStringCapacity??0,ceiling=Math.min(B.FRETOP,B.MEMSIZ-reserve);
  const liveLength=B.STREND-oldEnd;
  if(!Number.isInteger(reserve)||reserve<0||!Number.isInteger(start)||start<0||!Number.isInteger(oldEnd)||oldEnd<start||newEnd+liveLength>=ceiling||newEnd+liveLength>65536)throw new RangeError('RENUM: недостаточно доступной памяти');
  const verification=new Uint8Array(65536);verification.set(candidate.image,start);
  snapshotRenumProgram(verification,start,newEnd);
  const locations=(memory,end)=>{const result=new Map();for(let p=start;p+2<end;){const next=memory[p]|memory[p+1]<<8;if(!next)break;result.set(memory[p+2]|memory[p+3]<<8,{start:p+4,end:next-1});p=next;}return result;};
  const oldLines=locations(MEM,oldEnd),newLines=locations(verification,newEnd);
  const applyDefinitions=state.services.def_plan_renum?.((line,expression)=>{
    const old=oldLines.get(line),renumbered=candidate.mapping.get(line)??line,next=newLines.get(renumbered);
    if(!old||!next||expression<old.start||expression>old.end||old.end-old.start!==next.end-next.start)throw new Error('RENUM: не удалось безопасно перенести DEF FN');
    for(let i=0;i<old.end-old.start;i++)if(MEM[old.start+i]!==verification[next.start+i])throw new Error('RENUM: строка DEF FN изменилась');
    return {line:renumbered,expression:next.start+(expression-old.start)};
  });
  // All validation is complete before the first write.
  const oldLiveEnd=B.STREND;
  MEM.copyWithin(newEnd,oldEnd,oldLiveEnd);MEM.set(candidate.image,start);
  if(newEnd+liveLength<oldLiveEnd)MEM.fill(0,newEnd+liveLength,oldLiveEnd);
  B.VARTAB=newEnd;B.ARYTAB=newEnd+scalarLength;B.STREND=newEnd+liveLength;B.DATPTR=(start-1)&65535;B.DATLIN=0;
  applyDefinitions?.();
  if(candidate.mapping.has(state.msxLastExecutedLine))state.msxLastExecutedLine=candidate.mapping.get(state.msxLastExecutedLine);
}
