// SCREEN 2 PAINT: bounded flood fill using the existing pixel and span model.
// Does not use video.pixels(): sprites do not form BASIC graphics borders.
import {TOKENS,ERROR_CODES} from './tables.mjs';
import {setGraphicsPosition,setScreen2Span} from './msx-graphics.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

export function createMsxPaint({services,state,video,onChange}) {
  const fail=name=>{services[name]();throw Error(`${name} returned`);};
  const expect=c=>{if(services.CHRGOT()!==c)fail('SNERR');services.CHRGET();};
  const coordinate=v=>{const n=Math.trunc(v);if(!Number.isFinite(n)||n < -32768||n>32767){state.X=ERROR_CODES.ERROV;services.ERROR();throw Error('ERROR returned');}return n;};
  const color=v=>{const n=Math.trunc(v);if(!Number.isFinite(n)||n<0||n>15)fail('FCERR');return n;};
  const word=v=>((v&65535)<<16)>>16;
  function paint(relative,dx,dy,fill,border) {
    services.expr_require_end();if((state.screenMode??0)!==2)fail('FCERR');
    const prev=state.graphicsCursor??{x:0,y:0},x=relative?word(prev.x+dx):dx,y=relative?word(prev.y+dy):dy;
    setGraphicsPosition(state,x,y);if(x<0||x>255||y<0||y>191)return true;
    const snapshot=new Uint8Array(256*192),visited=new Uint8Array(256*192),queue=new Uint32Array(256*192),bases=video.screen2Bases();
    for(let yy=0;yy<192;yy++)for(let xx=0;xx<256;xx++){
      const offset=((yy>>3)*256)+(xx&0xf8)+(yy&7),bits=video.read(bases.pattern+offset),attr=video.read(bases.color+offset);
      snapshot[yy*256+xx]=(bits&(0x80>>(xx&7)))?attr>>4:attr&15;
    }
    const start=y*256+x;if(snapshot[start]===border)return true;
    let head=0,tail=0;queue[tail++]=start;visited[start]=1;
    const offer=i=>{if(!visited[i]&&snapshot[i]!==border){visited[i]=1;queue[tail++]=i;}};
    while(head<tail){const p=queue[head++],px=p&255,py=p>>8;if(px>0)offer(p-1);if(px<255)offer(p+1);if(py>0)offer(p-256);if(py<191)offer(p+256);}
    for(let yy=0;yy<192;yy++)for(let xx=0;xx<256;){if(!visited[yy*256+xx]){xx++;continue;}const startX=xx;while(xx+1<256&&visited[yy*256+xx+1])xx++;setScreen2Span(video,startX,xx,yy,fill);xx++;}
    onChange?.(video);return true;
  }
  function execute() {
    let relative=false;if(services.CHRGOT()===TOKENS.STEPTK){relative=true;services.CHRGET();}
    expect(40);let phase='x',dx,dy,fill,border;
    const nextStep=()=>{
      if(phase==='done')return null;
      if(phase==='x')return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept(value){dx=coordinate(value);expect(44);phase='y';}});
      if(phase==='y')return createMsxArgumentStep(state,services,{kind:'number',options:{stopAtRightParen:true},accept(value){dy=coordinate(value);expect(41);fill=state.colors?.[0]??15;border=fill;if(services.CHRGOT()!==44){phase='paint';return;}services.CHRGET();if(services.CHRGOT()===44){services.CHRGET();phase='border';}else phase='fill';}});
      if(phase==='fill')return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept(value){fill=color(value);border=fill;if(services.CHRGOT()===44){services.CHRGET();phase='border';}else phase='paint';}});
      if(phase==='border')return createMsxArgumentStep(state,services,{kind:'number',accept(value){border=color(value);phase='paint';}});
      return ()=>{paint(relative,dx,dy,fill,border);phase='done';};
    };
    const runner=createMsxStatementRunner(nextStep);
    if(!runner.resume())services.msxSuspendStatement(runner);
  }
  return {execute};
}
