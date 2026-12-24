// LSET/RSET on string variables, including overlapping FIELD record buffers.
import {TOKENS, ERROR_CODES} from './tables.mjs';

export function tryMsxStringSet(state, services) {
  if (!services?.IS_MSX || (state.A!==76 && state.A!==82)) return false;
  const {MEM,B}=state, at=offset=>MEM[(B.TXTPTR+offset)&65535];
  if(at(1)!==83 || at(2)!==69 || at(3)!==84) return false;
  if(at(4)!==32 && at(4)!==9 && !(at(4)>=65 && at(4)<=90)) return false;
  const right=state.A===82;
  for(let i=0;i<4;i++)services.CHRGET();
  const {address,type}=services.expr_parse_any_lvalue();
  const arrayStart=B.ARYTAB,arrayEnd=B.STREND;
  if(type!==2){state.X=ERROR_CODES.ERRTM;services.ERROR();}
  if(services.CHRGOT()!==TOKENS.EQULTK)services.SNERR();
  services.CHRGET();
  const originalLength=MEM[address], value=services.expr_string_value();
  const target=address>=arrayStart && address<arrayEnd ? address+(B.ARYTAB-arrayStart) : address;
  services.expr_require_end();
  const result=new Uint8Array(originalLength);result.fill(32);
  const copy=value.subarray(0,originalLength);
  result.set(copy,right?originalLength-copy.length:0);
  state.msxFieldPreserve=true;
  try {
    services.expr_store_string(target,result);
    for(const other of services.io_field_update?.(target,result)??[])services.expr_store_string(other.address,other.bytes);
  }
  finally { state.msxFieldPreserve=false; }
  return true;
}
