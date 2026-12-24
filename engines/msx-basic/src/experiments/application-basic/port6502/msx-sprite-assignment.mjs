import {ERROR_CODES, TOKENS} from './tables.mjs';
import {createMsxStatementRunner, createMsxArgumentStep} from './msx-statement-runner.mjs';

export function assignMsxSprite(state, services, {spritePatternIndex, video, events, host}) {
  if(services.CHRGOT()!==40)services.SNERR();services.CHRGET();
  let index;
  const runner=createMsxStatementRunner([
    createMsxArgumentStep(state,services,{kind:'number',options:{stopAtRightParen:true},accept:value=>{index=spritePatternIndex(value);}}),
    ()=>{
      if(services.CHRGOT()!==41)services.SNERR();services.CHRGET();
      if(services.CHRGOT()!==TOKENS.EQULTK)services.SNERR();services.CHRGET();
      if(!services.expr_next_is_string()){state.X=ERROR_CODES.ERRTM;services.ERROR();}
    },
    createMsxArgumentStep(state,services,{kind:'string',accept:bytes=>{
      services.expr_require_end();video.writeSpritePattern(index,state.spriteSize??0,bytes);
      if(events.watching('sprite')&&video.hasSpriteCollision())events.signal('sprite',0);
      host.videoChanged?.(video);
    }}),
  ]);
  if(!runner.resume())services.msxSuspendStatement(runner);
}
