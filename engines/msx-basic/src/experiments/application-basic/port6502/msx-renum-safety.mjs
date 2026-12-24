// Conservative preflight for forms the current RENUM reference rewriter does
// not establish as safe. This does not constitute a complete BASIC parser.
import {TOKENS} from './tables.mjs';

export function scanRenumUnsupported(body,{extendedReferences=false}={}) {
  if(!(body instanceof Uint8Array))throw new TypeError('Expected tokenized line body');
  const issues=[];let quoted=false,data=false;
  const digit=c=>c>=48&&c<=57,space=c=>c===32||c===9;
  const firstNumber=index=>{let i=index;while(space(body[i]))i++;return digit(body[i])?i:-1;};
  for(let i=0;i<body.length;i++){
    const c=body[i];
    if(c===34){quoted=!quoted;continue;}
    if(quoted)continue;
    if(data){if(c===58)data=false;continue;}
    if(c===TOKENS.REMTK)break;
    if(c===TOKENS.DATATK){data=true;continue;}
    if((!extendedReferences&&[TOKENS.RESTOREK,TOKENS.RUNK,0xfb].includes(c))||c===TOKENS.RETURTK){
      const pos=firstNumber(i+1);if(pos>=0)issues.push({kind:'unclassified-line-target',offset:pos});
      continue;
    }
    let target=i+1,multiple=c===TOKENS.GOTOTK||c===TOKENS.GOSUTK;
    if(c===TOKENS.GOTK){while(space(body[target]))target++;if(body[target]!==TOKENS.TOTK)continue;target++;multiple=true;}
    else if(!multiple&&c!==TOKENS.THENTK&&c!==0xf0&&!(extendedReferences&&[TOKENS.RESTOREK,TOKENS.RUNK,0xfb].includes(c)))continue;
    for(;;){
      const start=firstNumber(target);if(start<0)break;
      let end=start;while(digit(body[end]))end++;
      let next=end;while(space(body[next]))next++;
      if([TOKENS.PLUSTK,TOKENS.MINUTK,TOKENS.MULTK,TOKENS.DIVK,TOKENS.POWK,43,45,42,47,94,46].includes(body[next]))issues.push({kind:'computed-line-target',offset:start});
      if(!multiple||body[next]!==44)break;
      target=next+1;
    }
  }
  return issues;
}
