import {TOKENS} from './tables.mjs';

// Direct-mode DELETE. The dot uses the same last-line state as LIST.
// Program-mode DELETE needs a separate editor/continuation contract.
export function tryMsxDelete(state, services) {
  if(!services?.IS_MSX || state.A!==68) return false;
  const {MEM,B}=state, at=n=>MEM[(B.TXTPTR+n)&65535];
  if(at(1)!==69 || at(2)!==TOKENS.LETK || at(3)!==69) return false;
  if((B.TXTPTR>>>8)!==2) throw new Error('DELETE из программы пока не поддерживается');
  for(let i=0;i<4;i++) services.CHRGET();
  const current=()=>services.CHRGOT();
  function number() {
    let c=current();
    if(c===46){if(!Number.isInteger(state.msxLastExecutedLine))services.SNERR();const line=state.msxLastExecutedLine;services.CHRGET();return line;}
    if(c<48||c>57)return null;
    let value=0;while(c>=48&&c<=57) {value=value*10+c-48;if(value>65529)services.FCERR();services.CHRGET();c=current();}
    return value;
  }
  const start=number();let end=start;
  if(current()===170 || current()===45) {services.CHRGET();end=number();}
  else if(start===null) services.SNERR();
  services.expr_require_end();
  if(start===null && end===null) services.SNERR();
  if(start!==null && end!==null && start>end) services.FCERR();
  let first=null, after=null, startFound=start===null, endFound=end===null;
  for(let p=B.TXTTAB;state.rd16(p)!==0;) {
    const next=state.rd16(p), line=state.rd16((p+2)&65535);
    if(line===start) startFound=true;
    if(line===end) endFound=true;
    if((start===null || line>=start) && (end===null || line<=end)) {if(first===null)first=p;after=next;}
    p=next;
  }
  if(!startFound || !endFound || first===null) services.FCERR();
  const removed=after-first, oldEnd=B.STREND;
  MEM.copyWithin(first,after,oldEnd);MEM.fill(0,oldEnd-removed,oldEnd);
  B.VARTAB-=removed;B.ARYTAB-=removed;B.STREND-=removed;
  B.DATPTR=(B.TXTTAB-1)&65535;services.LNKPRG();
  return true;
}
