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
  if(typeof state.services?.def_has_definitions!=='function'||state.services.def_has_definitions())throw new Error('RENUM: ссылки DEF FN не проверены');
  if(state.msxEvents && (typeof state.msxEvents.hasRegisteredTargets!=='function'||state.msxEvents.hasRegisteredTargets()))throw new Error('RENUM: ссылки обработчиков событий не проверены');
  if(B.ARYTAB!==oldEnd||B.STREND!==oldEnd||B.FRETOP!==B.MEMSIZ||B.TEMPPT!==TEMPST)throw new Error('RENUM: перенос живых переменных и строк не поддерживается');
  for(let i=0;i<candidate.sourceImage.length;i++)if(MEM[start+i]!==candidate.sourceImage[i])throw new Error('RENUM: программа изменилась после подготовки');
  const reserve=state.msxStringCapacity??0,ceiling=Math.min(B.FRETOP,B.MEMSIZ-reserve);
  if(!Number.isInteger(reserve)||reserve<0||!Number.isInteger(start)||start<0||!Number.isInteger(oldEnd)||oldEnd<start||newEnd>=ceiling||newEnd>65536)throw new RangeError('RENUM: недостаточно доступной памяти');
  const verification=new Uint8Array(65536);verification.set(candidate.image,start);
  snapshotRenumProgram(verification,start,newEnd);
  // All validation is complete before the first write.
  MEM.set(candidate.image,start);if(newEnd<oldEnd)MEM.fill(0,newEnd,oldEnd);
  B.VARTAB=B.ARYTAB=B.STREND=newEnd;B.DATPTR=(start-1)&65535;B.DATLIN=0;
  if(candidate.mapping.has(state.msxLastExecutedLine))state.msxLastExecutedLine=candidate.mapping.get(state.msxLastExecutedLine);
}
