// SCREEN 2 LINE: points, relative coordinates, outline and filled rectangles.
// Pixel writes share the PSET/BIOS SETC model; no audio or browser side effects.
import {TOKENS,ERROR_CODES} from './tables.mjs';
import {setGraphicsPosition,setScreen2Pixel,setScreen2Span} from './msx-graphics.mjs';

export function createMsxLine({services,state,video,onChange}) {
  if(!services || !state || !video) throw new TypeError('LINE requires parser, state and video');
  const error=name=>{ services[name](); throw new Error(`${name} returned`); };
  const signedWord=n=>((n&0xffff)<<16)>>16;
  function expect(code) { if(services.CHRGOT()!==code) error('SNERR'); services.CHRGET(); }
  function coordinate(value) {
    const n=Math.trunc(value);
    if(!Number.isFinite(n)||n < -32768 || n > 32767) {state.X=ERROR_CODES.ERROV;services.ERROR();throw new Error('ERROR returned');}
    return n;
  }
  function point(anchor) {
    let relative=false;
    if(services.CHRGOT()===TOKENS.STEPTK) {relative=true;services.CHRGET();}
    expect(40);const x=coordinate(services.FRMEVL_C());expect(44);
    const y=coordinate(services.FRMEVL_C());expect(41);
    return relative ? {x:signedWord(anchor.x+x),y:signedWord(anchor.y+y)} : {x,y};
  }
  function execute() {
    const previous=state.graphicsCursor??{x:0,y:0};
    const c=services.CHRGOT();
    const first=(c===TOKENS.MINUTK || c===45) ? previous : point(previous);
    if(services.CHRGOT()!==TOKENS.MINUTK && services.CHRGOT()!==45) error('SNERR');
    services.CHRGET(); const last=point(first);
    let color=state.colors?.[0]??15, shape='LINE';
    if(services.CHRGOT()===44) {
      services.CHRGET();
      if(services.CHRGOT()!==44) {
        if(state.Z) error('SNERR');
        const value=services.FRMEVL_C(); if(!Number.isFinite(value)) error('FCERR');
        color=Math.trunc(value);if(color<0 || color>15) error('FCERR');
      }
      if(services.CHRGOT()===44) {
        services.CHRGET(); if(services.CHRGOT()!==66) error('SNERR');
        services.CHRGET();shape='B';
        if(services.CHRGOT()===70) {services.CHRGET();shape='BF';}
      }
    }
    services.expr_require_end();
    if((state.screenMode??0)!==2) error('FCERR');
    setGraphicsPosition(state,last.x,last.y);
    let changed=false;
    const pixel=(x,y)=>{changed=setScreen2Pixel(video,x,y,color)||changed;};
    // Integer Bresenham with bounded signed-word inputs; off-screen pixels are
    // clipped by the common PSET helper while logical cursor stays unclipped.
    const line=(x0,y0,x1,y1)=>{
      // MSX1 resolves half-pixel ties from the upper endpoint, independently
      // of the command's direction; the logical cursor still uses `last`.
      if(y0>y1) { [x0,x1]=[x1,x0]; [y0,y1]=[y1,y0]; }
      const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;
      let distance=dx+dy;
      for(;;) {pixel(x0,y0);if(x0===x1&&y0===y1)break;const twice=2*distance;
        if(twice>=dy){distance+=dy;x0+=sx;}if(twice<=dx){distance+=dx;y0+=sy;}}
    };
    if(shape==='LINE') {
      // MSX1 bounds each endpoint before rasterizing, even when both lie
      // outside; retain the unbounded endpoint in the BASIC graphics cursor.
      const clamp=(n,max)=>Math.max(0,Math.min(max,n));
      line(clamp(first.x,255),clamp(first.y,191),clamp(last.x,255),clamp(last.y,191));
    }
    else {
      const x0=Math.min(first.x,last.x),x1=Math.max(first.x,last.x),y0=Math.min(first.y,last.y),y1=Math.max(first.y,last.y);
      if(shape==='B') {
        // MSX1 clamps rectangle endpoints before drawing its outline, even
        // when both endpoints lie outside the same edge.
        const clamp=(n,max)=>Math.max(0,Math.min(max,n));
        const left=clamp(x0,255),right=clamp(x1,255),top=clamp(y0,191),bottom=clamp(y1,191);
        line(left,top,right,top);line(right,top,right,bottom);
        line(right,bottom,left,bottom);line(left,bottom,left,top);
      } else {
        // PAL clamps both corners before filling, including boxes wholly
        // beyond one edge; the original final point remains the cursor.
        const clamp=(n,max)=>Math.max(0,Math.min(max,n));
        const left=clamp(x0,255),right=clamp(x1,255),top=clamp(y0,191),bottom=clamp(y1,191);
        for(let y=top;y<=bottom;y++)changed=setScreen2Span(video,left,right,y,color)||changed;
      }
    }
    if(changed)onChange?.(video);
  }
  return {execute};
}
