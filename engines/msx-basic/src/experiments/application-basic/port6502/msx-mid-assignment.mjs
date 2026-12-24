// MID$ as an MSX BASIC statement. Positions are one-based; replacement
// cannot change the destination string's length.
import {ERROR_CODES, TOKENS} from './tables.mjs';
import {createMsxStatementRunner, createMsxArgumentStep, createMsxLvalueStep} from './msx-statement-runner.mjs';

export function assignMsxMid(state,h) {
  const {MEM}=state;
  const requireChar=ch=>{if(h.CHRGOT()!==ch)h.SNERR();h.CHRGET();};
  const byte=(value,minimum)=>{if(!Number.isFinite(value))h.FCERR();const n=Math.trunc(value);if(n<minimum||n>255)h.FCERR();return n;};
  requireChar(40);let address,resolve,arrayStart,arrayEnd,start,length=255;
  const runner=createMsxStatementRunner([
    createMsxLvalueStep(state,h,target=>{
      ({address,resolve}=target);if(resolve)address=resolve();
      arrayStart=state.B.ARYTAB;arrayEnd=state.B.STREND;
      if(target.type!==2){state.X=ERROR_CODES.ERRTM;h.ERROR();}
      requireChar(44);
    }),
    createMsxArgumentStep(state,h,{kind:'number',options:{allowListSeparators:true,stopAtRightParen:true},accept:value=>{start=byte(value,1);}}),
    ()=>{
      if(h.CHRGOT()!==44)return;
      h.CHRGET();return createMsxArgumentStep(state,h,{kind:'number',options:{stopAtRightParen:true},accept:value=>{length=byte(value,0);}})();
    },
    ()=>{requireChar(41);requireChar(TOKENS.EQULTK);},
    createMsxArgumentStep(state,h,{kind:'string',accept:replacement=>{
      h.expr_require_end();
      const target=resolve?resolve():address>=arrayStart&&address<arrayEnd?address+(state.B.ARYTAB-arrayStart):address;
      const oldLength=MEM[target],ptr=state.rd16((target+1)&65535);
      if(length>0&&start>oldLength)h.FCERR();
      const result=MEM.slice(ptr,ptr+oldLength),offset=start-1;
      const count=Math.max(0,Math.min(length,replacement.length,oldLength-offset));
      if(count){
        result.set(replacement.subarray(0,count),offset);state.msxFieldPreserve=true;
        try{h.expr_store_string(target,result);for(const other of h.io_field_update?.(target,result)??[])h.expr_store_string(other.address,other.bytes);}
        finally{state.msxFieldPreserve=false;}
      }
    }}),
  ]);
  if(!runner.resume())h.msxSuspendStatement(runner);
}
