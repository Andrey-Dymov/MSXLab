// Initial SCREEN 2 DRAW subset. Unsupported GML is rejected before drawing.
import {setGraphicsPosition,setScreen2Pixel} from './msx-graphics.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

export function tryMsxDraw(state,services,onChange) {
  if(!services?.IS_MSX || state.A!==68)return false;
  const {MEM,B}=state,at=n=>MEM[(B.TXTPTR+n)&65535];
  if(at(1)!==82||at(2)!==65||at(3)!==87)return false;
  if(![32,9,34].includes(at(4)))return false;
  for(let i=0;i<4;i++)services.CHRGET();
  if(!services.expr_next_is_string()){state.X=24;services.ERROR();}
  const normalizeGml=text=>text.toUpperCase().replace(/ /g,'');
  const finish=value=>{
  let input=normalizeGml(String.fromCharCode(...value));
  services.expr_require_end();
  if((state.screenMode??0)!==2)services.FCERR();
  const steps=[];let i=0,blank=false,stay=false,expansions=0;
  const skip=()=>{while(input[i]===' '||input[i]==='\t')i++;};
  const separator=()=>{skip();if(input[i]===';'){i++;skip();if(i===input.length)throw new Error('DRAW: после разделителя ожидается команда');}};
  const number=(signed=false)=>{
    skip();
    let variableSign=1;
    if(signed&&(input[i]==='+'||input[i]==='-')&&input[i+1]==='='){
      variableSign=input[i]==='-'?-1:1;i++;
    }
    if(input[i]==='='){
      i++;const match=/^([A-Z][A-Z0-9]*)(%?);/.exec(input.slice(i));
      if(!match)throw new Error('DRAW: ожидается числовая переменная с завершающей точкой с запятой');
      i+=match[0].length;const name=match[1],explicitInteger=match[2]==='%';
      let n0=name.charCodeAt(0),n1=name.length>1?name.charCodeAt(1):0;
      if(!explicitInteger && state.msxDefaultString?.[n0-65]){state.X=24;services.ERROR();}
      if(explicitInteger || state.msxDefaultInteger?.[n0-65])n0|=128;
      const address=services.expr_variable_by_name(n0,n1,true);
      const value=new DataView(MEM.buffer,MEM.byteOffset,MEM.byteLength).getFloat64(address,true);
      const n=Math.trunc(value)*variableSign;if(!Number.isFinite(n)||n< -32768||n>32767)services.FCERR();return n;
    }
    const start=i;if(signed&&(input[i]==='+'||input[i]==='-'))i++;
    const digits=i;while(i<input.length&&input[i]>='0'&&input[i]<='9')i++;
    if(i===digits)throw new Error('DRAW: ожидается числовой параметр');
    const n=Number(input.slice(start,i));if(!Number.isSafeInteger(n))throw new Error('DRAW: слишком большой параметр');return n;
  };
  while(i<input.length){
    skip();if(i===input.length)break;const cmd=input[i++];
    if(cmd==='B'){blank=true;continue;}if(cmd==='N'){stay=true;continue;}
    if(cmd==='X'){
      if(blank||stay)throw new Error('DRAW: префикс перед X пока не поддерживается');
      skip();const match=/^([A-Z][A-Z0-9]*)(\$?);/.exec(input.slice(i));
      if(!match)throw new Error('DRAW: после X ожидается строковая переменная с точкой с запятой');
      if(++expansions>64)throw new Error('DRAW: слишком глубокая вложенность X');
      const name=match[1],n0=name.charCodeAt(0),n1=(name.length>1?name.charCodeAt(1):0)|128;
      if(!match[2] && !state.msxDefaultString?.[n0-65]){state.X=24;services.ERROR();}
      const address=services.expr_variable_by_name(n0,n1,true),length=MEM[address];
      const pointer=MEM[(address+1)&65535]|(MEM[(address+2)&65535]<<8);
      let nested='';for(let j=0;j<length;j++)nested+=String.fromCharCode(MEM[(pointer+j)&65535]);
      i+=match[0].length;
      if(input.length+nested.length>65536)throw new Error('DRAW: слишком длинный вложенный макрос');
      input=input.slice(0,i)+normalizeGml(nested)+input.slice(i);
      continue;
    }
    if(cmd==='A'||cmd==='C'||cmd==='S'){
      if(blank||stay)throw new Error('DRAW: префикс перед установкой параметра не поддерживается');
      const n=number();if(n<0||n>(cmd==='A'?3:cmd==='C'?15:255))services.FCERR();steps.push({cmd,n});separator();continue;
    }
    if('UDLREFGH'.includes(cmd)){
      const n=number();if(n<0||n>255)services.FCERR();steps.push({cmd,n,blank,stay});blank=false;stay=false;separator();continue;
    }
    if(cmd==='M'){
      skip();const relative=input[i]==='+'||input[i]==='-';const x=number(true);skip();
      if(input[i++]!==',')throw new Error('DRAW: ожидалась запятая в M');
      const y=number(true);if(x< -32768||x>32767||y< -32768||y>32767)services.FCERR();
      steps.push({cmd,x,y,relative,blank,stay});blank=false;stay=false;separator();continue;
    }
    throw new Error(`DRAW: команда ${cmd} пока не поддерживается`);
  }
  if(blank||stay)throw new Error('DRAW: префикс без команды');
  const video=state.msxVideo;if(!video)throw new Error('DRAW: видеорежим недоступен');
  let {x,y}=state.graphicsCursor??{x:0,y:0};
  let color=state.msxDrawColor??state.colors?.[0]??15,scale=state.msxDrawScale??4,angle=state.msxDrawAngle??0,changed=false;
  const dirs={U:[0,-1],D:[0,1],L:[-1,0],R:[1,0],E:[1,-1],F:[1,1],G:[-1,1],H:[-1,-1]};
  const pixel=(px,py)=>{changed=setScreen2Pixel(video,px,py,color)||changed;};
  const line=(x0,y0,x1,y1)=>{
    const dx=Math.abs(x1-x0),sx=x0<x1?1:-1,dy=-Math.abs(y1-y0),sy=y0<y1?1:-1;let err=dx+dy;
    for(;;){pixel(x0,y0);if(x0===x1&&y0===y1)break;const twice=2*err;if(twice>=dy){err+=dy;x0+=sx;}if(twice<=dx){err+=dx;y0+=sy;}}
  };
  for(const step of steps){
    if(step.cmd==='A'){angle=step.n;continue;}
    if(step.cmd==='C'){color=step.n;continue;}
    if(step.cmd==='S'){scale=step.n||4;continue;}
    let tx,ty;
    if(step.cmd==='M'){
      if(step.relative){
        let dx=Math.trunc(step.x*scale/4),dy=Math.trunc(step.y*scale/4);
        for(let turn=0;turn<angle;turn++)[dx,dy]=[dy,-dx];
        tx=x+dx;ty=y+dy;
      }else{tx=step.x;ty=step.y;}
    }else{
      const distance=Math.trunc(step.n*scale/4);let [dx,dy]=dirs[step.cmd];
      for(let turn=0;turn<angle;turn++)[dx,dy]=[dy,-dx];
      tx=x+dx*distance;ty=y+dy*distance;
    }
    if(!step.blank)line(x,y,tx,ty);
    if(!step.stay){x=tx;y=ty;}
  }
  state.msxDrawColor=color;state.msxDrawScale=scale;state.msxDrawAngle=angle;setGraphicsPosition(state,x,y);
  if(changed)onChange?.(video);
  };
  const runner=createMsxStatementRunner([createMsxArgumentStep(state,services,{kind:'string',accept:finish})]);
  if(!runner.resume())services.msxSuspendStatement(runner);
  return true;
}
