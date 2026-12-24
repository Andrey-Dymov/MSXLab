// MID$ as an MSX BASIC statement. Positions are one-based; replacement
// cannot change the destination string's length.
import { ERROR_CODES, TOKENS } from './tables.mjs';

export function assignMsxMid(state, h) {
  const {MEM}=state;
  const requireChar=ch=>{ if(h.CHRGOT()!==ch)h.SNERR(); h.CHRGET(); };
  const byte=(value, minimum)=>{
    if(!Number.isFinite(value)) h.FCERR();
    const n=Math.trunc(value); if(n<minimum||n>255)h.FCERR(); return n;
  };
  requireChar(40);
  const {address,type}=h.expr_parse_any_lvalue();
  const arrayStart=state.B.ARYTAB,arrayEnd=state.B.STREND;
  if(type!==2){state.X=ERROR_CODES.ERRTM;h.ERROR();}
  requireChar(44);
  const start=byte(h.FRMEVL_C(),1);
  let length=255;
  if(h.CHRGOT()===44){h.CHRGET();length=byte(h.FRMEVL_C(),0);}
  requireChar(41);
  requireChar(TOKENS.EQULTK);
  const replacement=h.expr_string_value();
  h.expr_require_end();
  const target=address>=arrayStart && address<arrayEnd ? address+(state.B.ARYTAB-arrayStart) : address;
  const oldLength=MEM[target], ptr=state.rd16((target+1)&65535);
  if(length>0 && start>oldLength)h.FCERR();
  const result=MEM.slice(ptr,ptr+oldLength), offset=start-1;
  const count=Math.max(0,Math.min(length,replacement.length,oldLength-offset));
  if(count){
    result.set(replacement.subarray(0,count),offset);state.msxFieldPreserve=true;
    try {h.expr_store_string(target,result);for(const other of h.io_field_update?.(target,result)??[])h.expr_store_string(other.address,other.bytes);}
    finally {state.msxFieldPreserve=false;}
  }
}
