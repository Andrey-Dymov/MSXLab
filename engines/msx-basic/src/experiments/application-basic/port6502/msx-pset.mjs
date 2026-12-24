// SCREEN 2 PSET/PRESET: BIOS MAPXYC ($15DF) and SETC ($167E/$186C).
// Operates on existing VRAM only; no audio or rendering side effects.
import {TOKENS,ERROR_CODES} from './tables.mjs';
import {setGraphicsPosition,setScreen2Pixel} from './msx-graphics.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

export function createMsxPset({services, state, video, onChange}) {
  if (!services || !state || !video) throw new TypeError('PSET requires parser, state and video');
  const error = name => { services[name](); throw new Error(`${name} returned`); };
  function coordinate(value) {
    const n=Math.trunc(value);
    if (!Number.isFinite(n) || n < -32768 || n > 32767) {state.X=ERROR_CODES.ERROV;services.ERROR();throw new Error('ERROR returned');}
    return n;
  }
  function colorByte(value) {
    if (!Number.isFinite(value)) return error('FCERR');
    const n=Math.trunc(value);
    if (n<0 || n>15) return error('FCERR');
    return n;
  }
  function expect(code) {
    if (services.CHRGOT()!==code) error('SNERR');
    services.CHRGET();
  }
  const signedWord = n => ((n & 0xffff) << 16) >> 16;
  function execute({preset=false}={}) {
    let relative=false;
    if (services.CHRGOT()===TOKENS.STEPTK) { relative=true; services.CHRGET(); }
    expect(40);let phase='x',dx,dy,color;
    const nextStep=()=>{
      if(phase==='done')return null;
      if(phase==='x')return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept(value){dx=coordinate(value);expect(44);phase='y';}});
      if(phase==='y')return createMsxArgumentStep(state,services,{kind:'number',options:{stopAtRightParen:true},accept(value){dy=coordinate(value);expect(41);color=state.colors?.[preset?1:0] ?? (preset?4:15);if(services.CHRGOT()===44){services.CHRGET();phase='color';}else phase='draw';}});
      if(phase==='color')return createMsxArgumentStep(state,services,{kind:'number',accept(value){color=colorByte(value);phase='draw';}});
      return ()=>{services.expr_require_end();if((state.screenMode??0)!==2)return error('FCERR');
        const prev=state.graphicsCursor??{x:0,y:0};
        const x=relative?signedWord(prev.x+dx):dx,y=relative?signedWord(prev.y+dy):dy;
        setGraphicsPosition(state,x,y);if(setScreen2Pixel(video,x,y,color))onChange?.(video);phase='done';};
    };
    const runner=createMsxStatementRunner(nextStep);
    if(!runner.resume())services.msxSuspendStatement(runner);
  }
  return {execute};
}
