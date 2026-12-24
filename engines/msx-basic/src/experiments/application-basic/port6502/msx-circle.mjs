// Initial SCREEN 2 CIRCLE implementation. Raster equivalence with a physical
// VDP and exact angle-boundary rounding have not yet been established.
import {TOKENS,ERROR_CODES} from './tables.mjs';
import {setGraphicsPosition,setScreen2Pixel} from './msx-graphics.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

export function tryMsxCircle(state,services,onChange) {
  if(!services?.IS_MSX || state.A!==67)return false;
  const {MEM,B}=state,at=n=>MEM[(B.TXTPTR+n)&65535];
  if(![73,82,67,76,69].every((v,i)=>at(i+1)===v))return false;
  const next=at(6);
  if(next!==32 && next!==9 && next!==40 && next!==TOKENS.STEPTK)return false;
  for(let i=0;i<6;i++)services.CHRGET();
  const error=name=>{services[name]();throw new Error(`${name} returned`);};
  const expect=c=>{if(services.CHRGOT()!==c)error('SNERR');services.CHRGET();};
  const integer=(value,min,max,overflow=false)=>{
    const n=Math.trunc(value);
    if(overflow&&(!Number.isFinite(n)||n< -32768||n>32767)){state.X=ERROR_CODES.ERROV;services.ERROR();throw new Error('ERROR returned');}
    if(!Number.isFinite(n)||n<min||n>max)error('FCERR');return n;
  };
  let relative=false;
  if(services.CHRGOT()===TOKENS.STEPTK){relative=true;services.CHRGET();}
  expect(40);let x,y,radius,phase='x';const optional=[];
  const draw=()=>{
  services.expr_require_end();
  const color=optional[0]===undefined?(state.colors?.[0]??15):integer(optional[0],0,15);
  const aspect=optional[3]===undefined?1:optional[3];
  if(!Number.isFinite(aspect)||aspect<0)error('FCERR');
  const rawStart=optional[1]??0,rawEnd=optional[2]??(2*Math.PI),full=optional[1]===undefined&&optional[2]===undefined;
  if(!Number.isFinite(rawStart)||!Number.isFinite(rawEnd)||Math.abs(rawStart)>2*Math.PI||Math.abs(rawEnd)>2*Math.PI)error('FCERR');
  const start=Math.abs(rawStart),end=Math.abs(rawEnd);
  if((state.screenMode??0)!==2)error('FCERR');
  if(relative){const prev=state.graphicsCursor??{x:0,y:0};x=((x+prev.x)&0xffff)<<16>>16;y=((y+prev.y)&0xffff)<<16>>16;}
  const video=state.msxVideo;if(!video)throw new Error('CIRCLE: видеорежим недоступен');
  setGraphicsPosition(state,x,y);
  let changed=false;
  const rx=Math.round(aspect>1?radius/aspect:radius),ry=Math.round(aspect>1?radius:radius*aspect);
  const drawPixel=(px,py)=>{changed=setScreen2Pixel(video,px,py,color)||changed;};
  const withinArc=(px,py)=>{
    if(full||radius===0)return true;
    let theta=Math.atan2(ry?(y-py)/ry:0,rx?(px-x)/rx:0);if(theta<0)theta+=2*Math.PI;
    return start<=end ? theta>=start-1e-12&&theta<=end+1e-12 : theta>=start-1e-12||theta<=end+1e-12;
  };
  const pixel=(px,py)=>{if(withinArc(px,py))drawPixel(px,py);};
  if(rx===0){for(let dy=-ry;dy<=ry;dy++)pixel(x,y+dy);}
  else if(ry===0){for(let dx=-rx;dx<=rx;dx++)pixel(x+dx,y);}
  else {
    let dx=0,dy=ry;
    const rx2=rx*rx,ry2=ry*ry;
    let px=0,py=2*rx2*dy,d=ry2-rx2*ry+0.25*rx2;
    const plot=()=>{pixel(x+dx,y+dy);pixel(x-dx,y+dy);pixel(x-dx,y-dy);pixel(x+dx,y-dy);};
    while(px<py){plot();dx++;px+=2*ry2;if(d<0)d+=ry2+px;else{dy--;py-=2*rx2;d+=ry2+px-py;}}
    d=ry2*(dx+0.5)**2+rx2*(dy-1)**2-rx2*ry2;
    while(dy>=0){plot();dy--;py-=2*rx2;if(d>0)d+=rx2-py;else{dx++;px+=2*ry2;d+=rx2-py+px;}}
  }
  if(!full){
    const endpoint=angle=>({x:x+Math.round(rx*Math.cos(angle)),y:y-Math.round(ry*Math.sin(angle))});
    const line=(endPoint)=>{
      let px=x,py=y;const dx=Math.abs(endPoint.x-px),sx=px<endPoint.x?1:-1,dy=-Math.abs(endPoint.y-py),sy=py<endPoint.y?1:-1;let d=dx+dy;
      for(;;){drawPixel(px,py);if(px===endPoint.x&&py===endPoint.y)break;const twice=2*d;if(twice>=dy){d+=dy;px+=sx;}if(twice<=dx){d+=dx;py+=sy;}}
    };
    const first=endpoint(start),last=endpoint(end);
    drawPixel(first.x,first.y);drawPixel(last.x,last.y);
    if(rawStart<0)line(first);if(rawEnd<0)line(last);
  }
  if(changed)onChange?.(video);
  return true;
  };
  const nextStep=()=>{
    if(phase==='done')return null;
    if(phase==='options')return ()=>{
      if(services.CHRGOT()!==44){draw();phase='done';return;}
      if(optional.length===4)error('SNERR');services.CHRGET();
      if(state.Z||services.CHRGOT()===58)error('SNERR');
      if(services.CHRGOT()===44)optional.push(undefined);else phase='option';
    };
    const current=phase;
    return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:current!=='y',stopAtRightParen:current==='y'},accept(value){
      if(current==='x'){x=integer(value,-32768,32767,true);expect(44);phase='y';return;}
      if(current==='y'){y=integer(value,-32768,32767,true);expect(41);expect(44);phase='radius';return;}
      if(current==='radius'){radius=integer(value,0,32767,true);phase='options';return;}
      optional.push(value);phase='options';
    }});
  };
  const runner=createMsxStatementRunner(nextStep);
  if(!runner.resume())services.msxSuspendStatement(runner);
  return true;
}
