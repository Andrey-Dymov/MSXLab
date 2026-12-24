// Conservative direct-mode subset: unknown statements are rejected before writes.
import {TOKENS} from './tables.mjs';
import {snapshotRenumProgram} from './msx-renum-snapshot.mjs';
import {stageRenumFromState} from './msx-renum-stage.mjs';
import {commitRenumCandidate} from './msx-renum-commit.mjs';

function safeStatement(body) {
  let i=0;const skip=()=>{while(body[i]===32||body[i]===9)i++;};
  const number=()=>{skip();const start=i;while(body[i]>=48&&body[i]<=57)i++;return i>start;};
  const identifier=()=>{
    skip();if(!(body[i]>=65&&body[i]<=90))return false;
    i++;while((body[i]>=65&&body[i]<=90)||(body[i]>=48&&body[i]<=57))i++;
    if([35,36,37,33].includes(body[i]))i++;return true;
  };
  const expression=(depth=0)=>{
    if(depth>32)return false;
    const operand=()=>{
      skip();while(body[i]===TOKENS.PLUSTK||body[i]===TOKENS.MINUTK||body[i]===TOKENS.NOTTK){i++;skip();}
      if(body[i]===40){i++;if(!expression(depth+1))return false;skip();if(body[i++]!==41)return false;return true;}
      if(body[i]===34){i++;while(i<body.length&&body[i]!==34)i++;if(body[i++]!==34)return false;return true;}
      if(body[i]>=48&&body[i]<=57){number();if(body[i]===46){i++;while(body[i]>=48&&body[i]<=57)i++;}return true;}
      return identifier();
    };
    if(!operand())return false;
    for(;;){
      skip();const first=body[i];
      if(![TOKENS.PLUSTK,TOKENS.MINUTK,TOKENS.MULTK,TOKENS.DIVK,TOKENS.POWK,TOKENS.ANDK,TOKENS.ORK,TOKENS.GREATK,TOKENS.EQULTK,TOKENS.LESSTK].includes(first))return true;
      i++;const second=body[i];
      if((first===TOKENS.LESSTK&&(second===TOKENS.EQULTK||second===TOKENS.GREATK))||(first===TOKENS.GREATK&&second===TOKENS.EQULTK))i++;
      if(!operand())return false;
    }
  };
  skip();const op=body[i++];
  if(op===TOKENS.REMTK)return true;
  if(op===TOKENS.DATATK){
    let quoted=false;
    for(;i<body.length;i++){if(body[i]===34)quoted=!quoted;else if(body[i]===58&&!quoted)return false;}
    return true;
  }
  // These statements have no line-number operands. Preserve their arguments
  // verbatim, but reject control-flow tokens rather than guessing their role.
  if([TOKENS.INPUTNTK,TOKENS.INPUTK,TOKENS.DIMK,TOKENS.READK,TOKENS.WAITK,
      TOKENS.LOADTK,TOKENS.SAVETK,TOKENS.POKEN,TOKENS.PRINTNTK,TOKENS.CONTK,
      TOKENS.LISTK,TOKENS.CLEARK,TOKENS.CMDTK,TOKENS.SYSTK,TOKENS.OPENTK,
      TOKENS.CLOSETK,TOKENS.GETK,TOKENS.SCRATK,TOKENS.DEFK].includes(op)) {
    let quoted=false;
    for(;i<body.length;i++) {
      const c=body[i];
      if(c===34){quoted=!quoted;continue;}
      if(!quoted && [TOKENS.IFK,TOKENS.ONK,TOKENS.GOTOTK,TOKENS.GOSUTK,
          TOKENS.GOTK,TOKENS.THENTK,TOKENS.RESTOREK,TOKENS.RUNK,0xf0,0xfb].includes(c))return false;
    }
    return !quoted;
  }
  skip();
  if([TOKENS.ENDTK,TOKENS.STOPK,TOKENS.RETURTK].includes(op))return i===body.length;
  if(op===TOKENS.GOTOTK||op===TOKENS.GOSUTK){
    const start=i;while(body[i]>=48&&body[i]<=57)i++;
    if(i===start)return false;skip();return i===body.length;
  }
  if(op===TOKENS.GOTK){
    if(body[i++]!==TOKENS.TOTK)return false;
    if(!number())return false;skip();return i===body.length;
  }
  if([TOKENS.RESTOREK,TOKENS.RUNK,0xfb].includes(op)){
    if(i===body.length)return true;
    if(op===0xfb&&body[i]===TOKENS.NEXTK){i++;skip();return i===body.length;}
    const start=i;while(body[i]>=48&&body[i]<=57)i++;
    if(i===start)return false;skip();return i===body.length;
  }
  if(op===TOKENS.FORTK){
    if(!identifier())return false;skip();if(body[i++]!==TOKENS.EQULTK||!expression())return false;
    skip();if(body[i++]!==TOKENS.TOTK||!expression())return false;skip();
    if(body[i]===TOKENS.STEPTK){i++;if(!expression())return false;skip();}
    return i===body.length;
  }
  if(op===TOKENS.NEXTK){
    if(i===body.length)return true;
    do {if(!identifier())return false;skip();if(body[i]!==44)return i===body.length;i++;} while(true);
  }
  if(op===TOKENS.IFK||op===TOKENS.ONK){
    if(!expression())return false;skip();
    if(op===TOKENS.IFK){
      const branch=()=>{skip();if(body[i]===TOKENS.GOTOTK){i++;skip();}return number();};
      if(body[i]===TOKENS.THENTK){i++;if(!branch())return false;}
      else if(body[i]===TOKENS.GOTOTK){i++;if(!number())return false;}
      else return false;
      skip();
      if(i===body.length)return true;
      if(body[i++]!==0xf0||!branch())return false;skip();return i===body.length;
    }
    if(body[i]!==TOKENS.GOTOTK&&body[i]!==TOKENS.GOSUTK)return false;
    i++;
    let hasSlot=false;
    do {skip();if(body[i]>=48&&body[i]<=57){if(!number())return false;hasSlot=true;skip();}if(body[i]!==44)return hasSlot&&i===body.length;hasSlot=true;i++;} while(true);
  }
  if(op===TOKENS.LETK||(op>=65&&op<=90)){
    if(op!==TOKENS.LETK)i--;
    if(!identifier())return false;skip();if(body[i++]!==TOKENS.EQULTK)return false;
    if(!expression())return false;skip();return i===body.length;
  }
  if(op===TOKENS.PRINTK){
    while(i<body.length){
      if(!expression())return false;
      skip();if(i===body.length)return true;
      if(body[i]!==44&&body[i]!==59)return false;
      i++;skip();
    }
    return true;
  }
  return false;
}

function safeLine(body) {
  let start=0,quoted=false;
  for(let i=0;i<body.length;i++){
    const c=body[i];
    if(c===34){quoted=!quoted;continue;}
    if(quoted)continue;
    // REM consumes the rest of the physical line, including colons.
    if(c===TOKENS.REMTK)return safeStatement(body.slice(start));
    if(c===58){if(!safeStatement(body.slice(start,i)))return false;start=i+1;}
  }
  return safeStatement(body.slice(start));
}

export function tryMsxRenum(state,services) {
  if(!services?.IS_MSX||state.A!==82)return false;
  const {MEM,B}=state,at=n=>MEM[(B.TXTPTR+n)&65535];
  if(![69,78,85,77].every((c,i)=>at(i+1)===c))return false;
  if(![0,58,32,9,44,...Array.from({length:10},(_,i)=>48+i)].includes(at(5)))return false;
  if((B.TXTPTR>>>8)!==2)throw new Error('RENUM: доступен только прямой режим');
  for(let i=0;i<5;i++)services.CHRGET();
  let parameters='';
  while(services.CHRGOT()!==0&&services.CHRGOT()!==58){
    const c=services.CHRGOT();if(!((c>=48&&c<=57)||c===44||c===32||c===9))throw new Error('RENUM: неподдерживаемые параметры');
    parameters+=String.fromCharCode(c);services.CHRGET();
  }
  if(services.CHRGOT()===58)throw new Error('RENUM: продолжение команды не поддерживается');
  const lines=snapshotRenumProgram(MEM,B.TXTTAB,B.VARTAB);
  if(!lines.every(line=>safeLine(line.body)))throw new Error('RENUM: строка программы не входит в безопасный набор');
  const staged=stageRenumFromState(state,parameters,{extendedReferences:true});
  const originalByNew=new Map(lines.map(line=>[staged.mapping.get(line.number),line]));
  commitRenumCandidate(state,{...staged,safeToCommit:true},{allowMissing:true});
  for(const missing of staged.missing){
    services.outs(`Undefined line ${missing.target} in ${originalByNew.get(missing.line).number}`);
    services.CRDO();
  }
  return true;
}
