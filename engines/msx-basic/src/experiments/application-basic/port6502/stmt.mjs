// Statement handlers derived from BASIC-M6502-CPORT/cport/stmt.c.
// Copyright (c) Microsoft Corporation. Distributed under MIT license.
// Deliberately incomplete: see exported handler names and tests.
import { TOKENS, ERROR_CODES, BRK_MSG } from './tables.mjs';
import {isDirectMode} from './direct-mode.mjs';
import {parseUsingFormat,formatUsingValues,UsingDigitLimitError} from './msx-using-format.mjs';
import { beginMsxWait } from './msx-wait.mjs';
import { rejectMsxBaseWrite } from './msx-base.mjs';
import {createMsxStatementRunner,createMsxArgumentStep,createMsxLvalueStep} from './msx-statement-runner.mjs';
import {createMsxOutputLease} from './msx-output-lease.mjs';

// State is createState(); h supplies parser, I/O, error and control callbacks.
// Callbacks operate on the same state and must throw/transfer on ERROR and SNERR.
export function createStatements(s, h) {
  const {MEM, B} = s;
  const fail = code => { s.X = code; h.ERROR(); throw new Error('ERROR callback returned'); };
  const word = x => x & 0xffff;
  const pushWord = value => { s.PSHA((value >>> 8) & 255); s.PSHA(value & 255); };
  const popWord = () => { const lo = s.PLA(), hi = s.PLA(); return lo | (hi << 8); };
  const pushDouble = value => { const b=new ArrayBuffer(8), view=new DataView(b); view.setFloat64(0,value,true); for(let i=7;i>=0;i--)s.PSHA(view.getUint8(i)); };
  const popDouble = () => { const b=new ArrayBuffer(8), view=new DataView(b); for(let i=0;i<8;i++)view.setUint8(i,s.PLA()); return view.getFloat64(0,true); };
  const skipToEnd = () => { while (MEM[B.TXTPTR] !== 0) B.TXTPTR=word(B.TXTPTR+1); h.CHRGOT(); };
  const gotoLine = line => { B.LINNUM=line; h.FNDLIN(); if(!s.C)fail(ERROR_CODES.ERRUS); B.TXTPTR=word(B.LOWTR-1); };
  const expressionAddress = () => { const v=h.FRMEVL_C(); if(!Number.isFinite(v)||v < -32768||v>65535)h.FCERR(); return word(Math.trunc(v)); };
  const expectComma = () => { if(h.CHRGOT()!==44)h.SNERR(); h.CHRGET(); };
  const stringBytes = value => value instanceof Uint8Array ? value : value.data.slice(0,value.length);
  // Pointer immediately after a DATA comma (or an entered DATA statement).
  // Needed to distinguish an empty final field from the end of DATA.
  let msxExpectedAt=-1;
  function LET() {
    if(s.services?.IS_MSX && rejectMsxBaseWrite(s,h))return;
    if(s.services?.IS_MSX && h.CHRGOT()===0xd9) {h.CHRGET();h.msxWriteTime();return;}
    if(s.services?.IS_MSX && h.CHRGOT()===0xff) { h.CHRGET(); h.msxSpriteAssign(); return; }
    let variable,arrayStart,arrayEnd,value;
    const acceptTarget=result=>{variable=result;if(variable.resolve)variable.resolve();arrayStart=B.ARYTAB;arrayEnd=B.STREND;};
    const target=()=>variable.resolve?variable.resolve():s.services?.IS_MSX && variable.address>=arrayStart && variable.address<arrayEnd ? variable.address+(B.ARYTAB-arrayStart) : variable.address;
    const steps=[
      ()=>s.services?.IS_MSX ? createMsxLvalueStep(s,h,acceptTarget)() : acceptTarget(h.expr_parse_any_lvalue()),
      ()=>{if(h.CHRGOT()!==TOKENS.EQULTK && s.A!==61)h.SNERR();h.CHRGET();},
      ()=>s.services?.IS_MSX ? createMsxArgumentStep(s,h,{kind:variable.type===2?'string':'number',accept:v=>{value=v;}})() : (value=variable.type===2?h.expr_string_value():h.FRMEVL_C(),undefined),
      ()=>{h.expr_require_end();if(variable.type===2)h.expr_store_string(target(),value);else h.expr_store_variable(target(),variable.type===1,value);},
    ];
    const runner=createMsxStatementRunner(steps);
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function PRINT({allowKeyboardInput=true,allowNumericKeyboardInput=true,resumeWithLease=null}={}) {
    if(s.services?.IS_MSX && h.CHRGOT()===35){h.CHRGET();return PRINTN();}
    // CRUNCH retains U and G while tokenizing SIN inside USING.
    if(s.services?.IS_MSX && h.CHRGOT()===85 && MEM[word(B.TXTPTR+1)]===TOKENS.SINK && MEM[word(B.TXTPTR+2)]===71){
      h.CHRGET();h.CHRGET();h.CHRGET();return PRINT_USING({allowKeyboardInput,resumeWithLease});
    }
    let suppress=false,done=false;
    if(s.Z){h.CRDO();return;}
    const argument=(kind,options,accept,allowed=true)=>{
      if(s.services?.IS_MSX && allowKeyboardInput && allowed)
        return createMsxArgumentStep(s,h,{kind,options,accept})();
      accept(kind==='string'?h.expr_string_value():h.FRMEVL_C());
    };
    const nextStep=()=>{
      if(done)return null;
      return ()=>{
      const c=h.CHRGOT();
      if(c===0||c===58||(s.services?.IS_MSX && c===0xf0)){if(!suppress)h.CRDO();done=true;return;}
      if(c===59){suppress=true;h.CHRGET();return;}
      if(c===44){suppress=true;do{h.OUTSPC();}while(B.TRMPOS%14);h.CHRGET();return;}
      if(c===TOKENS.TABTK||c===TOKENS.SPCTK){
        h.CHRGET();return argument('number',{stopAtRightParen:true},value=>{if(!Number.isFinite(value)||value<0||value>255)h.FCERR();
        let amount=Math.trunc(value);if(h.CHRGOT()!==41)h.SNERR();h.CHRGET();
        if(c===TOKENS.SPCTK){while(amount-->0)h.OUTSPC();}
        else {if(!s.services?.IS_MSX && B.TRMPOS>=amount)h.CRDO();while(B.TRMPOS<amount)h.OUTSPC();}
        },allowNumericKeyboardInput);
      }
      suppress=false;
      if(h.expr_next_is_string() && !h.expr_string_has_relation?.()){
        return argument('string',{allowListSeparators:true},value=>{for(const ch of stringBytes(value))h.OUTDO(ch);});
      }
      return argument('number',{allowListSeparators:true},value=>h.print_number(value),allowNumericKeyboardInput);
      };
    };
    const runner=createMsxStatementRunner(nextStep);
    if(!runner.resume()){
      h.msxSuspendStatement({resume(){return resumeWithLease?resumeWithLease(()=>runner.resume()):runner.resume();},cancel(){runner.cancel();}});
      return false;
    }
    return true;
  }
  function PRINT_USING({allowKeyboardInput=true,resumeWithLease=null}={}){
    if(!h.expr_next_is_string())fail(ERROR_CODES.ERRTM);
    let parts,fields;
    const initialize=value=>{
    const format=String.fromCharCode(...stringBytes(value));
    if(h.CHRGOT()!==59)h.SNERR();h.CHRGET();
    try { parts=parseUsingFormat(format); }
    catch(error) { if(error instanceof UsingDigitLimitError)h.FCERR(); throw error; }
    if(!parts){
      if(/^[A-Za-z _:%]+$/.test(format)){for(const ch of format)h.OUTDO(ch.charCodeAt(0));h.FCERR();}
      throw new Error('PRINT USING: неподдерживаемый формат пока не реализован');
    }
    fields=parts.filter(part=>part.kind!=='literal');
    };
    const values=[];
    let trailing=false,needsSeparator=false,phase='format';
    const argument=(kind,accept)=>{
      if(s.services?.IS_MSX && allowKeyboardInput)
        return createMsxArgumentStep(s,h,{kind,options:{allowListSeparators:true},accept})();
      accept(kind==='string'?h.expr_string_value():h.FRMEVL_C());
    };
    const nextStep=()=>{
      if(phase==='done')return null;
      if(phase==='format')return ()=>argument('string',value=>{initialize(value);phase='values';});
      return ()=>{
      if(needsSeparator){
        trailing=false;needsSeparator=false;
        if(h.CHRGOT()===44){
          h.CHRGET();
          if(s.Z||h.CHRGOT()===58||h.CHRGOT()===0xf0)throw new Error('PRINT USING: завершающая запятая пока не поддерживается');
          return;
        }
        if(h.CHRGOT()===59){h.CHRGET();trailing=true;return;}
        phase='output';
      }
      if(phase==='output'){
        h.expr_require_end();for(const ch of formatUsingValues(parts,values))h.OUTDO(ch);
        if(!trailing)h.CRDO();phase='done';return;
      }
      const current=h.CHRGOT();
      if(current===0||current===58||current===0xf0){if(!values.length)h.SNERR();phase='output';return;}
      const stringValue=h.expr_next_is_string()&&!h.expr_string_has_relation?.();
      if(fields[values.length%fields.length].kind==='number'){
        if(stringValue)return argument('string',()=>fail(ERROR_CODES.ERRTM));
        return argument('number',value=>{values.push(value);needsSeparator=true;});
      }else{
        if(!stringValue)return argument('number',()=>fail(ERROR_CODES.ERRTM));
        return argument('string',value=>{values.push(stringBytes(value).slice());needsSeparator=true;});
      }
      };
    };
    const runner=createMsxStatementRunner(nextStep);
    if(!runner.resume()){
      h.msxSuspendStatement({resume(){return resumeWithLease?resumeWithLease(()=>runner.resume()):runner.resume();},cancel(){runner.cancel();}});
      return false;
    }
    return true;
  }
  function LPRINT() {
    const lease=createMsxOutputLease(s,h,{kind:'printer'});
    lease.runInitial(()=>PRINT({resumeWithLease:fn=>lease.resume(fn)}));
  }
  function REM(){skipToEnd();}
  function DATA(){let quoted=false;while(MEM[B.TXTPTR]!==0){const c=MEM[B.TXTPTR];if(c===34)quoted=!quoted;if(c===58&&!quoted)break;B.TXTPTR=word(B.TXTPTR+1);}h.CHRGOT();}
  function CLEAR(){
    let capacity, upper;
    const finish=()=>{
    h.expr_require_end();
    const newTop=upper===undefined?B.MEMSIZ:upper+1;
    const newCapacity=capacity??s.msxStringCapacity??0;
    if((capacity!==undefined||upper!==undefined) && newTop-B.VARTAB<=newCapacity)h.OMERR();
    if(s.services?.IS_MSX){s.msxErrorHandler=0;s.msxErrorActive=false;}
    if(upper!==undefined){B.MEMSIZ=newTop;s.wr16(0xfc4a,upper);}
    h.CLEARC();
    if(capacity!==undefined)s.msxStringCapacity=capacity;
    };
    if(!s.services?.IS_MSX||s.Z||h.CHRGOT()===58){finish();return;}
    let phase=h.CHRGOT()===44?'upperSeparator':'capacity';
    const runner=createMsxStatementRunner(()=>{
      if(phase==='done')return null;
      if(phase==='capacity')return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:value=>{
        capacity=Math.trunc(value);if(!Number.isFinite(capacity)||capacity<0||capacity>65535)h.FCERR();phase='upperSeparator';}});
      if(phase==='upperSeparator')return ()=>{
        if(h.CHRGOT()!==44){finish();phase='done';return;}
        h.CHRGET();if(s.Z||h.CHRGOT()===58)h.SNERR();phase='upper';};
      return createMsxArgumentStep(s,h,{kind:'number',accept:raw=>{const value=Math.trunc(raw);
        if(!Number.isFinite(value)||value< -32768||value>65535)h.FCERR();
        upper=word(value);if(upper<0x831f||upper>0xf380)h.FCERR();
        if(upper+1>(s.msxMaxBasicMemory??B.MEMSIZ))throw new Error('CLEAR: верхний адрес вне доступной памяти интерпретатора');
        finish();phase='done';}});
    });
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function SYS(){
    const finish=value=>{if(!Number.isFinite(value)||value<0||value>65535)h.FCERR();h.expr_require_end();};
    if(!s.services?.IS_MSX){finish(h.FRMEVL_C());return;}
    const runner=createMsxStatementRunner([createMsxArgumentStep(s,h,{kind:'number',accept:finish})]);
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function DIM(){h.expr_dim_arrays();}
  function RUN(){
    if(s.services?.IS_MSX){s.msxErrorHandler=0;s.msxErrorActive=false;if(h.expr_next_is_string()){
      let path;const finish=()=>{let preserve=false;
      if(h.CHRGOT()===44){h.CHRGET();if(h.CHRGOT()!==82)h.SNERR();h.CHRGET();preserve=true;}
      h.expr_require_end();
      if(!h.msxProgramExists(path)){s.msxNextErrorNumber=53;fileError();}
      s.msxPreserveChannels=preserve;
      try { h.SCRTCH();if(!h.LOADBAS(path)){s.msxNextErrorNumber=53;fileError();}h.CLEARC(); }
      finally { s.msxPreserveChannels=false; }
      h.msxResetRandom();h.STXTPT();};
      const runner=createMsxStatementRunner([
        createMsxArgumentStep(s,h,{kind:'string',options:{allowListSeparators:true},accept:value=>{path=pathFromBytes(value);}}),
        finish,
      ]);
      if(!runner.resume())h.msxSuspendStatement(runner);return;
    }}
    if(!s.Z){h.LINGET();h.expr_require_end();const target=B.LINNUM;h.CLEARC();if(s.services?.IS_MSX)h.msxResetRandom();gotoLine(target);return;}
    h.CLEARC();if(s.services?.IS_MSX)h.msxResetRandom();h.STXTPT();
  }
  function GOTO(){h.LINGET();h.expr_require_end();gotoLine(B.LINNUM);}
  function IF_(){
    let condition;
    const steps=[
      ()=>s.services?.IS_MSX?createMsxArgumentStep(s,h,{kind:'number',options:{stopAtThen:true},accept:value=>{condition=value;}})():(condition=h.FRMEVL_C(),undefined),
      ()=>{s.msxPendingCanReplace=true;try{finish(condition);}finally{s.msxPendingCanReplace=false;}},
    ];
    const runner=createMsxStatementRunner(steps);
    if(!runner.resume())h.msxSuspendStatement(runner);
    function finish(cond){if(h.CHRGOT()!==TOKENS.THENTK&&s.A!==TOKENS.GOTOTK)h.SNERR();h.CHRGET();
    if(cond===0){
      if(!s.services?.IS_MSX){skipToEnd();return;}
      let nested=0,quoted=false;
      while(MEM[B.TXTPTR]!==0){const c=MEM[B.TXTPTR];if(c===34)quoted=!quoted;
        if(!quoted){if(c===TOKENS.REMTK){skipToEnd();return;}if(c===TOKENS.IFK)nested++;if(c===0xf0){if(!nested)break;nested--;}}
        B.TXTPTR=word(B.TXTPTR+1);
      }
      if(MEM[B.TXTPTR]===0)return;
      h.CHRGET(); if(!s.C){GOTO();return;} B.TXTPTR=word(B.TXTPTR-1);h.execOne();return;
    }
    if(!s.C){GOTO();return;}B.TXTPTR=word(B.TXTPTR-1);if(s.services?.IS_MSX)h.execOne();else h.GONE();}
  }
  function END(){h.expr_require_end();h.io_close_all();if(s.RECOVER_ARMED)h.recover();}
  function STOP(){if(s.services?.IS_MSX && [TOKENS.ONK,0xe8,TOKENS.STOPK].includes(h.CHRGOT())){h.msxStopEventMode();return;}h.expr_require_end();B.OLDLIN=B.CURLIN;B.OLDTXT=B.TXTPTR;if(s.services?.IS_MSX){if(B.TRMPOS)h.CRDO();h.outs('Break');if(!isDirectMode(s))h.outs(' in '+(B.CURLIN&65535));h.CRDO();}else{h.outs(BRK_MSG);if(!isDirectMode(s))h.INPRT();}if(s.RECOVER_ARMED)h.recover();}
  function GOSUB(){h.LINGET();h.expr_require_end();const target=B.LINNUM;s.A=3;h.GETSTK();pushWord(B.CURLIN);pushWord(B.TXTPTR);s.PSHA(TOKENS.GOSUTK);gotoLine(target);}
  function RETURN_(){let target=null;if(s.services?.IS_MSX && !s.Z && h.CHRGOT()!==0xf0){if(s.C)h.SNERR();h.LINGET();target=B.LINNUM;}h.expr_require_end();for(;;){const marker=s.PLA();if(marker===TOKENS.GOSUTK){s.services?.msxEventReturn?.();break;}if(marker===TOKENS.FORTK){s.SP=(s.SP+22)&255;continue;}fail(ERROR_CODES.ERRRG);}B.TXTPTR=popWord();B.CURLIN=popWord();if(target!==null)gotoLine(target);}
  function FOR_(){
    let address,integer,resolve,arrayStart,arrayEnd,phase='target',initial,limit,step=1;
    const target=()=>resolve?resolve():s.services?.IS_MSX && address>=arrayStart && address<arrayEnd ? address+(B.ARYTAB-arrayStart) : address;
    const finish=()=>{
      h.expr_require_end();
      if(integer&&s.services?.IS_MSX&&(Math.trunc(step)<-32768||Math.trunc(step)>32767||Math.trunc(limit)<-32768||Math.trunc(limit)>32767))fail(ERROR_CODES.ERROV);
      const variable=target();h.expr_store_variable(variable,integer,initial);s.A=12;h.GETSTK();
      pushDouble(limit);pushDouble(step);pushWord(B.CURLIN);pushWord(B.TXTPTR);pushWord(variable);s.PSHA(TOKENS.FORTK);
    };
    function accept(value){
      if(phase==='initial'){initial=value;if(h.CHRGOT()!==TOKENS.TOTK)h.SNERR();h.CHRGET();phase='limit';return;}
      if(phase==='limit'){limit=value;if(h.CHRGOT()===TOKENS.STEPTK){h.CHRGET();phase='step';return;}phase='done';finish();return;}
      step=value;phase='done';finish();
    }
    const runner=createMsxStatementRunner(()=>{
      if(phase==='done')return null;
      if(phase==='target')return ()=>{
        const accept=variable=>{if(variable.type===2)fail(ERROR_CODES.ERRTM);address=variable.address;resolve=variable.resolve;integer=variable.integer??(variable.type===1);if(resolve)resolve();arrayStart=B.ARYTAB;arrayEnd=B.STREND;
          if(h.CHRGOT()!==TOKENS.EQULTK)h.SNERR();h.CHRGET();phase='initial';};
        if(s.services?.IS_MSX)return createMsxLvalueStep(s,h,accept)();
        accept(h.expr_parse_lvalue());
      };
      const options={stopAtForTo:phase==='initial',stopAtForStep:phase==='limit'};
      return ()=>s.services?.IS_MSX?createMsxArgumentStep(s,h,{kind:'number',options,accept})():(accept(h.FRMEVL_C()),undefined);
    });
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function NEXT(){
    const payload=22;let done=false;
    const accept=variable=>{
      if(variable?.type===2)fail(ERROR_CODES.ERRTM);
      const requested=variable?(variable.resolve?variable.resolve():variable.address):0;
      const separator=h.CHRGOT();if(separator!==0&&separator!==58&&separator!==44)h.SNERR();let pos=s.SP+1;
      while(pos<=255){if(MEM[0x100+pos]!==TOKENS.FORTK)fail(ERROR_CODES.ERRNF);const candidate=s.rd16(0x100+pos+1);if(!requested||candidate===requested)break;pos+=1+payload;}
      if(pos>255)fail(ERROR_CODES.ERRNF);s.SP=(pos-1)&255;s.PLA();const variableAddress=popWord(),body=popWord(),line=popWord(),step=popDouble(),limit=popDouble();
      const raw=new ArrayBuffer(8),view=new DataView(raw);for(let i=0;i<8;i++)view.setUint8(i,MEM[word(variableAddress+i)]);
      const integer=!!(MEM[word(variableAddress-2)]&128),value=view.getFloat64(0,true)+(integer&&s.services?.IS_MSX?Math.trunc(step):step);
      if(!Number.isFinite(value)||(integer&&(value< -32768||value>32767)))fail(ERROR_CODES.ERROV);
      h.expr_store_variable(variableAddress,integer,value);const compared=integer&&s.services?.IS_MSX?Math.trunc(value):value;
      if(step<0?compared>=limit:compared<=limit){pushDouble(limit);pushDouble(step);pushWord(line);pushWord(body);pushWord(variableAddress);s.PSHA(TOKENS.FORTK);B.CURLIN=line;B.TXTPTR=body;done=true;return;}
      if(separator!==44){done=true;return;}h.CHRGET();
    };
    const runner=createMsxStatementRunner(()=>{
      if(done)return null;
      if(s.Z)return ()=>accept(null);
      if(s.services?.IS_MSX)return createMsxLvalueStep(s,h,accept);
      return ()=>accept(h.expr_parse_lvalue());
    });
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function CONT(){h.expr_require_end();if((B.OLDTXT>>>8)===0)fail(ERROR_CODES.ERRCN);B.TXTPTR=B.OLDTXT;B.CURLIN=B.OLDLIN;}
  function RESTORE(){
    msxExpectedAt=-1;
    if(!s.services?.IS_MSX || s.Z){h.expr_require_end();B.DATPTR=word(B.TXTTAB-1);return;}
    h.LINGET();
    h.FNDLIN();if(!s.C)fail(ERROR_CODES.ERRUS);
    h.expr_require_end();
    let line=B.LOWTR;while(s.rd16(line)!==0){const next=s.rd16(line),number=s.rd16(word(line+2));
      let p=word(line+4);while(MEM[p]!==0){if(MEM[p]===TOKENS.DATATK){B.DATPTR=word(p+1);msxExpectedAt=B.DATPTR;B.DATLIN=number;return;}p=word(p+1);}
      line=next;
    } B.DATPTR=line;
  }
  function POKE(){
    if(!s.services?.IS_MSX){const address=expressionAddress();expectComma();const value=h.FRMEVL_C();if(!Number.isFinite(value)||value<0||value>255)h.FCERR();h.expr_require_end();MEM[address]=Math.trunc(value);return;}
    let address,value;
    const runner=createMsxStatementRunner([
      createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:n=>{if(!Number.isFinite(n)||n < -32768||n>65535)h.FCERR();address=word(Math.trunc(n));expectComma();}}),
      createMsxArgumentStep(s,h,{kind:'number',accept:n=>{if(!Number.isFinite(n)||n<0||n>255)h.FCERR();value=Math.trunc(n);}}),
      ()=>{h.expr_require_end();MEM[address]=value;},
    ]);
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function FNWAIT(){if(s.services?.IS_MSX){beginMsxWait(s,h);return;}const address=expressionAddress();expectComma();const mv=h.FRMEVL_C();if(mv<0||mv>255)h.FCERR();const mask=Math.trunc(mv)&255;let xor=0;if(h.CHRGOT()===44){h.CHRGET();const x=h.FRMEVL_C();if(x<0||x>255)h.FCERR();xor=Math.trunc(x)&255;}h.expr_require_end();while(((MEM[address]^xor)&mask)===0)h.ISCNTC();}
  const fileError=()=>fail(ERROR_CODES.ERRFD);
  function channelNumberValue(n,allowConsole){if(s.services?.IS_MSX&&Number.isFinite(n)&&Math.trunc(n)>(s.msxMaxFiles??1)){s.msxNextErrorNumber=52;fileError();}if(!Number.isFinite(n)||n<(allowConsole?0:1)||n>255)h.FCERR();return Math.trunc(n)&255;}
  function channelNumber(allowConsole){return channelNumberValue(h.FRMEVL_C(),allowConsole);}
  function pathFromBytes(value){const bytes=stringBytes(value);if(!bytes.length||bytes.includes(0)){if(s.services?.IS_MSX)s.msxNextErrorNumber=56;fileError();}const path=String.fromCharCode(...bytes);if(s.services?.IS_MSX)h.msxCheckFilePath(path);return path;}
  function parsePath(){if(!h.expr_next_is_string())fail(ERROR_CODES.ERRTM);return pathFromBytes(h.expr_string_value());}
  function PRINTN(){
    let channel;
    const openOutput=()=>{const next=h.CHRGOT();if(next!==0&&next!==58)expectComma();
    const lease=createMsxOutputLease(s,h,{kind:'channel',channel,
      initialFailure(){if(s.services?.IS_MSX)s.msxNextErrorNumber=h.io_channel_open(channel)?52:59;fileError();},
      changedFailure(){s.msxNextErrorNumber=59;fileError();}});
    lease.runInitial(allow=>PRINT({allowKeyboardInput:allow,resumeWithLease:fn=>lease.resume(fn)}));
    };
    if(!s.services?.IS_MSX){channel=channelNumber(false);openOutput();return;}
    const runner=createMsxStatementRunner([
      createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:value=>{channel=channelNumberValue(value,false);}}),
      ()=>{s.msxPendingCanReplace=true;try{openOutput();}finally{s.msxPendingCanReplace=false;}},
    ]);
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function CMD(){if(s.services?.IS_MSX)h.FCERR();const channel=channelNumber(true), next=h.CHRGOT();if(next!==0&&next!==58)expectComma();if(!h.io_select_output(channel))fileError();PRINT();}
  function LOAD(){
    if(!h.expr_next_is_string())fail(ERROR_CODES.ERRTM);
    let path;
    const runner=createMsxStatementRunner([
      ()=>s.services?.IS_MSX?createMsxArgumentStep(s,h,{kind:'string',options:{allowListSeparators:true},accept:value=>{path=pathFromBytes(value);}})():(path=parsePath(),undefined),
      ()=>finish(path),
    ]);
    if(!runner.resume())h.msxSuspendStatement(runner);
    function finish(path){let run=false;
    if(s.services?.IS_MSX&&h.CHRGOT()===44){h.CHRGET();if(h.CHRGOT()!==82)h.SNERR();h.CHRGET();run=true;}
    h.expr_require_end();
    // Disk BASIC keeps the current program until the target is found.
    if(s.services?.IS_MSX&&!h.msxProgramExists(path)){s.msxNextErrorNumber=53;fileError();}
    if(run){
      s.msxPreserveChannels=true;
      try { h.SCRTCH();if(!h.LOADBAS(path)){s.msxNextErrorNumber=53;fileError();}h.CLEARC(); }
      finally { s.msxPreserveChannels=false; }
      h.msxResetRandom();h.STXTPT();return;
    }
    h.SCRTCH();if(!h.LOADBAS(path))fileError();h.outs('LOADED');if(s.RECOVER_ARMED)h.recover();}
  }
  function SAVE(){
    if(!h.expr_next_is_string())fail(ERROR_CODES.ERRTM);
    let path;
    const runner=createMsxStatementRunner([
      ()=>s.services?.IS_MSX?createMsxArgumentStep(s,h,{kind:'string',options:{allowListSeparators:true},accept:value=>{path=pathFromBytes(value);}})():(path=parsePath(),undefined),
      ()=>finish(path),
    ]);
    if(!runner.resume())h.msxSuspendStatement(runner);
    function finish(path){let ascii=false;
    if(s.services?.IS_MSX&&h.CHRGOT()===44){h.CHRGET();if(h.CHRGOT()!==65)h.SNERR();h.CHRGET();ascii=true;}
    h.expr_require_end();if(!h.SAVEBAS(path,{ascii}))fileError();}
  }
  function OPEN(){
    if(s.services?.IS_MSX && h.expr_next_is_string()) {
      let path,mode,channel,recordLength=256,phase='path';
      const runner=createMsxStatementRunner(()=>{
        if(phase==='done')return null;
        if(phase==='path')return createMsxArgumentStep(s,h,{kind:'string',options:{allowListSeparators:true,stopAtOpenMode:true},accept:value=>{path=pathFromBytes(value);phase='mode';}});
        if(phase==='mode')return ()=>{
          let requested='';
          if(h.CHRGOT()===TOKENS.FORTK){h.CHRGET();
            if(h.CHRGOT()===TOKENS.INPUTK){requested='INPUT';h.CHRGET();}
            else if(h.CHRGOT()===79){for(const ch of 'OUTPUT'){if(h.CHRGOT()!==ch.charCodeAt(0))h.SNERR();h.CHRGET();}requested='OUTPUT';}
            else if(h.CHRGOT()===65){for(const ch of 'APP'){if(h.CHRGOT()!==ch.charCodeAt(0))h.SNERR();h.CHRGET();}if(h.CHRGOT()!==TOKENS.ENDTK)h.SNERR();h.CHRGET();requested='APPEND';}
            else h.SNERR();
          }else if(path.trim().toUpperCase()==='GRP:' || /^(?:(?:NUL|LPT|CRT):?|CON|PRN|LST)$/i.test(path.trim()))requested='OUTPUT';
          else requested='RANDOM';
          mode={INPUT:'rb',OUTPUT:'wb',APPEND:'ab',RANDOM:'random'}[requested];if(!mode)h.SNERR();
          if(h.CHRGOT()!==65)h.SNERR();h.CHRGET();if(h.CHRGOT()!==83)h.SNERR();h.CHRGET();if(h.CHRGOT()===35)h.CHRGET();phase='channel';
        };
        if(phase==='channel')return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true,stopAtOpenLen:true},accept:value=>{channel=channelNumberValue(value,false);phase='lenSyntax';}});
        if(phase==='lenSyntax')return ()=>{
          if(mode==='random'&&h.CHRGOT()===44){h.CHRGET();if(h.CHRGOT()!==TOKENS.LENK)h.SNERR();}
          if(h.CHRGOT()!==TOKENS.LENK){phase='open';return;}
          if(mode!=='random')h.SNERR();h.CHRGET();if(h.CHRGOT()!==TOKENS.EQULTK)h.SNERR();h.CHRGET();phase='len';
        };
        if(phase==='len')return createMsxArgumentStep(s,h,{kind:'number',accept:n=>{if(!Number.isFinite(n)||n<1||n>256)h.FCERR();recordLength=Math.trunc(n);phase='open';}});
        return ()=>{h.expr_require_end();if(channel>(s.msxMaxFiles??1)){s.msxNextErrorNumber=52;fileError();}if(h.io_channel_open(channel)){s.msxNextErrorNumber=54;fileError();}if(h.io_standard_path_open(path,mode)){s.msxNextErrorNumber=54;fileError();}if(!h.io_open_channel(channel,path,mode,{recordLength})){if(mode==='rb'||mode==='ab')s.msxNextErrorNumber=53;fileError();}phase='done';};
      });
      if(!runner.resume())h.msxSuspendStatement(runner);return;
    }
    if(s.services?.IS_MSX){
      let channel,path,mode='rb',phase='channel';
      const runner=createMsxStatementRunner(()=>{
        if(phase==='done')return null;
        if(phase==='channel')return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:value=>{channel=channelNumberValue(value,false);expectComma();phase='path';}});
        if(phase==='path')return ()=>{if(!h.expr_next_is_string())fail(ERROR_CODES.ERRTM);return createMsxArgumentStep(s,h,{kind:'string',options:{allowListSeparators:true},accept:value=>{path=pathFromBytes(value);phase='mode';}})();};
        if(phase==='mode')return ()=>{if(h.CHRGOT()!==44){phase='open';return;}h.CHRGET();if(!h.expr_next_is_string())fail(ERROR_CODES.ERRTM);
          return createMsxArgumentStep(s,h,{kind:'string',accept:value=>{const requested=String.fromCharCode(...stringBytes(value)).toUpperCase();if(requested==='INPUT'||requested==='I')mode='rb';else if(requested==='OUTPUT'||requested==='O')mode='wb';else if(requested==='APPEND'||requested==='A')mode='ab';else fileError();phase='open';}})();};
        return ()=>{h.expr_require_end();if(!h.io_open_channel(channel,path,mode))fileError();phase='done';};
      });
      if(!runner.resume())h.msxSuspendStatement(runner);return;
    }
    const channel=channelNumber(false);expectComma();finishLegacy(channel,parsePath());
    function finishLegacy(channel,path){let mode='rb';if(h.CHRGOT()===44){h.CHRGET();if(!h.expr_next_is_string())fail(ERROR_CODES.ERRTM);const requested=String.fromCharCode(...stringBytes(h.expr_string_value())).toUpperCase();if(requested==='INPUT'||requested==='I')mode='rb';else if(requested==='OUTPUT'||requested==='O')mode='wb';else if(requested==='APPEND'||requested==='A')mode='ab';else fileError();}h.expr_require_end();if(!h.io_open_channel(channel,path,mode))fileError();}
  }
  function CLOSE(){
    if(s.services?.IS_MSX){
      if(s.Z){h.io_close_all();return;}
      let done=false;
      const runner=createMsxStatementRunner(()=>{
        if(done)return null;
        if(h.CHRGOT()===35)h.CHRGET();
        return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:value=>{
          h.io_close_channel(channelNumberValue(value,false));
          if(h.CHRGOT()!==44){h.expr_require_end();done=true;return;}h.CHRGET();
        }});
      });
      if(!runner.resume())h.msxSuspendStatement(runner);return;
    }
    const channel=channelNumber(false);h.expr_require_end();h.io_close_channel(channel);
  }
  function ONGOTO(){if(s.services?.IS_MSX && h.CHRGOT()===0xd1){h.CHRGET();h.msxRegisterInterval();return;}if(s.services?.IS_MSX && h.CHRGOT()===0xfa){h.CHRGET();if(h.CHRGOT()!==TOKENS.GOTOTK)h.SNERR();h.CHRGET();if(s.C)h.SNERR();h.LINGET();const target=B.LINNUM;h.expr_require_end();if(target){h.FNDLIN();if(!s.C)fail(ERROR_CODES.ERRUS);}s.msxErrorHandler=target;if(!target&&s.msxErrorActive){B.CURLIN=s.msxErrorLine;s.X=s.msxErrorRaw;s.msxErrorActive=false;h.ERROR();}return;}if(s.services?.IS_MSX && [0xe6,0xe7,0xd5,TOKENS.STOPK].includes(h.CHRGOT())){const kind=s.A===0xe6?'strig':s.A===0xe7?'sprite':s.A===0xd5?'key':'stop';h.CHRGET();h.msxRegisterEvent(kind);return;}let selectedValue;
    const runner=createMsxStatementRunner([
      ()=>s.services?.IS_MSX?createMsxArgumentStep(s,h,{kind:'number',options:{stopAtOnTarget:true},accept:value=>{selectedValue=value;}})():(selectedValue=h.FRMEVL_C(),undefined),
      ()=>finish(selectedValue),
    ]);
    if(!runner.resume())h.msxSuspendStatement(runner);
    function finish(value){const which=Math.trunc(value),kind=h.CHRGOT();if(s.services?.IS_MSX&&(which<0||which>255))h.FCERR();if(kind!==TOKENS.GOTOTK&&kind!==TOKENS.GOSUTK)h.SNERR();h.CHRGET();let index=1,selected=0;for(;;){const token=h.CHRGOT(),empty=s.services?.IS_MSX && (token===44 || s.Z);if(empty && index===which)h.SNERR();if(!empty){if(s.C)h.SNERR();h.LINGET();}if(index++===which)selected=empty?0:B.LINNUM;if(h.CHRGOT()!==44){h.expr_require_end();break;}h.CHRGET();}if(!selected)return;if(kind===TOKENS.GOSUTK){pushWord(B.CURLIN);pushWord(B.TXTPTR);s.PSHA(TOKENS.GOSUTK);}gotoLine(selected);}}
  function parseTargetList(){
    const targets=[];
    for(;;){
      if(targets.length===64)h.SNERR();const arrayStart=B.ARYTAB,arrayEnd=B.STREND;
      const target=h.expr_parse_any_lvalue(),delta=B.ARYTAB-arrayStart;
      if(s.services?.IS_MSX && delta)for(const previous of targets)if(previous.address>=arrayStart&&previous.address<arrayEnd)previous.address+=delta;
      targets.push(target);if(h.CHRGOT()!==44){h.expr_require_end();return targets;}h.CHRGET();
    }
  }
  function parseHostNumber(pos,allowOctal=false,dataMode=false){let p=pos;while(MEM[p]===32)p=word(p+1);
    if(s.services?.IS_MSX && MEM[p]===38){p=word(p+1);const kind=String.fromCharCode(MEM[p]).toUpperCase(),radix=kind==='H'?16:kind==='B'?2:kind==='O'&&allowOctal?8:0;if(!radix)return null;p=word(p+1);let digits='';while(radix===16?/[0-9A-Fa-f]/.test(String.fromCharCode(MEM[p])):radix===8?MEM[p]>=48&&MEM[p]<=55:MEM[p]===48||MEM[p]===49){digits+=String.fromCharCode(MEM[p]);p=word(p+1);if(digits.length>16){if(allowOctal&&kind==='B'&&parseInt(digits,2)>65535)fail(ERROR_CODES.ERROV);return null;}}if(!digits){if(dataMode&&(MEM[p]===0||MEM[p]===44||MEM[p]===58))return {p,value:0};return null;}let value=parseInt(digits,radix);if(value>65535){if(allowOctal)fail(ERROR_CODES.ERROV);return null;}if(value>32767)value-=65536;while(MEM[p]===32)p=word(p+1);return {p,value};}
    let str='';while(str.length<95&&/[0-9.+Ee-]/.test(String.fromCharCode(MEM[p]))){str+=String.fromCharCode(MEM[p]);p=word(p+1);}if(!/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?$/.test(str))return null;const value=Number(str);if(!Number.isFinite(value))return null;while(MEM[p]===32)p=word(p+1);return {p,value};}
  function parseHostString(pos,fileInput=false){let p=pos;while(MEM[p]===32)p=word(p+1);const quoted=MEM[p]===34;if(quoted)p=word(p+1);const bytes=[];while(MEM[p]!==0&&(quoted?MEM[p]!==34:MEM[p]!==44&&(fileInput||MEM[p]!==58))){if(bytes.length===255)fail(ERROR_CODES.ERRLS);bytes.push(MEM[p]);p=word(p+1);}if(quoted){if(MEM[p]!==34)return null;p=word(p+1);}else if(!fileInput)while(bytes.at(-1)===32)bytes.pop();while(MEM[p]===32)p=word(p+1);return {p,value:Uint8Array.from(bytes)};}
  function assignInputValues(targets,pos,fileInput=false){let p=pos;for(let i=0;i<targets.length;i++){const {address,type}=targets[i], parsed=type===2?parseHostString(p,fileInput):parseHostNumber(p,fileInput&&!!s.services?.IS_MSX);if(!parsed)return null;p=parsed.p;if(type===2)h.expr_store_string(address,parsed.value);else h.expr_store_variable(address,type===1,parsed.value);if(i+1<targets.length){if(MEM[p]!==44)return null;p=word(p+1);}}while(MEM[p]===32)p=word(p+1);return p;}
  function INPUTN(){
    if(s.services?.IS_MSX){
      let channel,phase='channel';const targets=[];
      const runner=createMsxStatementRunner(()=>{
        if(phase==='done')return null;
        if(phase==='channel')return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:value=>{channel=channelNumberValue(value,false);expectComma();phase='target';}});
        if(phase==='target')return ()=>{
          if(targets.length===64)h.SNERR();
          const accept=target=>{targets.push(target);if(h.CHRGOT()!==44){h.expr_require_end();phase='read';}else h.CHRGET();};
          const frame=createMsxLvalueStep(s,h,accept,{parseFallback:()=>h.expr_parse_symbolic_lvalue()})();if(!frame)return;
          let lease=h.io_capture_suspended_input(channel);
          return {resume(){if(!lease.isCurrent())throw new Error('INPUT#: файловый канал изменился во время ожидания INPUT$');try{return frame.resume();}finally{lease=h.io_capture_suspended_input(channel);}},cancel(){frame.cancel();},accept:frame.accept};
        };
        return ()=>{
          if(!h.io_channel_readable(channel)){s.msxNextErrorNumber=h.io_channel_open(channel)?52:59;fileError();}
          const saved=B.TXTPTR,direct=(saved>>>8)===2,buffer=direct?MEM.slice(0x200,0x200+240):null;let ok=true;
          for(const target of targets){const address=target.resolve?target.resolve():target.address;
            const status=h.io_read_input_field(channel,0x200,240,target.type===2);
            const pos=status===1?assignInputValues([{address,type:target.type}],0x200,true):null;
            if(status===1&&target.type!==2){if(pos===null)h.expr_store_variable(address,target.type===1,0);continue;}
            if(pos===null||MEM[pos]!==0){if(status===0)s.msxNextErrorNumber=55;else if(status===-3)s.msxNextErrorNumber=14;else if(status===-4)s.msxNextErrorNumber=5;ok=false;break;}}
          if(direct)MEM.set(buffer,0x200);B.TXTPTR=saved;h.CHRGOT();if(!ok)fileError();phase='done';
        };
      });
      if(!runner.resume())h.msxSuspendStatement(runner);return;
    }
    const channel=channelNumber(false);expectComma();
    const targets=[];
    const finish=()=>{
      if(s.services?.IS_MSX&&!h.io_channel_readable(channel)){s.msxNextErrorNumber=h.io_channel_open(channel)?52:59;fileError();}
      const saved=B.TXTPTR,direct=(saved>>>8)===2,buffer=direct?MEM.slice(0x200,0x200+240):null;let ok=true;
      for(const target of targets){const address=target.resolve?target.resolve():target.address;
        const status=h.io_read_input_field(channel,0x200,240,target.type===2);
        const pos=status===1?assignInputValues([{address,type:target.type}],0x200,!!s.services?.IS_MSX):null;
        if(status===1&&s.services?.IS_MSX&&target.type!==2){if(pos===null)h.expr_store_variable(address,target.type===1,0);continue;}
        if(pos===null||MEM[pos]!==0){if(s.services?.IS_MSX){if(status===0)s.msxNextErrorNumber=55;else if(status===-3)s.msxNextErrorNumber=14;else if(status===-4)s.msxNextErrorNumber=5;}ok=false;break;}}
      if(direct)MEM.set(buffer,0x200);B.TXTPTR=saved;h.CHRGOT();if(!ok)fileError();};
    targets.push(...parseTargetList());finish();}
  function LINE_INPUT_FILE(){
    if(s.services?.IS_MSX && h.CHRGOT()===35){
      h.CHRGET();let channel,target,phase='channel',lease;
      const runner=createMsxStatementRunner(()=>{
        if(phase==='done')return null;
        if(phase==='channel')return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:value=>{channel=channelNumberValue(value,false);expectComma();phase='target';}});
        if(phase==='target')return ()=>{
          const step=createMsxLvalueStep(s,h,value=>{target=value;phase='read';});
          const frame=step();if(!frame)return;
          lease=h.io_capture_suspended_input(channel);
          return {resume(){if(!lease.isCurrent())throw new Error('LINE INPUT#: файловый канал изменился во время ожидания INPUT$');const result=frame.resume();lease=h.io_capture_suspended_input(channel);return result;},cancel(){frame.cancel();},accept:frame.accept};
        };
        return ()=>{if(target.type!==2)fail(ERROR_CODES.ERRTM);h.expr_require_end();const address=target.resolve?target.resolve():target.address;
          if(!h.io_channel_readable(channel)){s.msxNextErrorNumber=h.io_channel_open(channel)?52:59;fileError();}
          const line=h.msxReadChannelLine(channel);if(line.status!==1){if(line.status===0)s.msxNextErrorNumber=55;fileError();}h.expr_store_string(address,line.bytes);phase='done';};
      });
      if(!runner.resume())h.msxSuspendStatement(runner);return;
    }
    if(h.CHRGOT()===35){h.CHRGET();const channel=channelNumber(false);expectComma();
      const finish=target=>{if(target.type!==2)fail(ERROR_CODES.ERRTM);h.expr_require_end();
        const address=target.resolve?target.resolve():target.address;
        if(s.services?.IS_MSX&&!h.io_channel_readable(channel)){s.msxNextErrorNumber=h.io_channel_open(channel)?52:59;fileError();}const line=h.msxReadChannelLine(channel);if(line.status!==1){if(line.status===0&&s.services?.IS_MSX)s.msxNextErrorNumber=55;fileError();}h.expr_store_string(address,line.bytes);};
      finish(h.expr_parse_any_lvalue());return;}
    const finish=target=>{const {type}=target,address=target.resolve?target.resolve():target.address;if(type!==2)fail(ERROR_CODES.ERRTM);h.expr_require_end();
    const saved=B.TXTPTR,direct=(saved>>>8)===2,buffer=direct?MEM.slice(0x200,0x200+240):null;
    h.INLIN();if(!s.io_eof){let end=0x200;while(MEM[end]!==0)end++;while(end>0x200&&MEM[end-1]===32)end--;h.expr_store_string(address,MEM.slice(0x200,end));}
    if(direct)MEM.set(buffer,0x200);B.TXTPTR=saved;h.CHRGOT();};
    if(!s.services?.IS_MSX){finish(h.expr_parse_any_lvalue());return;}
    const runner=createMsxStatementRunner([createMsxLvalueStep(s,h,finish)]);
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function INPUT(){
    if(s.services?.IS_MSX && h.CHRGOT()===35){h.CHRGET();return INPUTN();}
    const prompt=[];if(h.CHRGOT()===34){h.CHRGET();while(MEM[B.TXTPTR]!==0&&MEM[B.TXTPTR]!==34){if(prompt.length===255)fail(ERROR_CODES.ERRLS);prompt.push(MEM[B.TXTPTR]);B.TXTPTR=word(B.TXTPTR+1);}if(MEM[B.TXTPTR]!==34)h.SNERR();B.TXTPTR=word(B.TXTPTR+1);if(h.CHRGOT()!==59&&s.A!==44)h.SNERR();h.CHRGET();}
    const targets=[];let done=false;
    const read=()=>{
      const resolved=targets.map(target=>({address:target.resolve?target.resolve():target.address,type:target.type}));
      const saved=B.TXTPTR,direct=(saved>>>8)===2,buffer=direct?MEM.slice(0x200,0x200+240):null;
      for(;;){for(const c of prompt)h.OUTDO(c);h.OUTQST();h.OUTSPC();h.INLIN();if(s.io_eof){if(direct)MEM.set(buffer,0x200);B.TXTPTR=saved;return;}const p=assignInputValues(resolved,0x200);if(p!==null&&MEM[p]===0)break;if(p!==null){h.outs('?EXTRA IGNORED');h.CRDO();break;}h.outs('?REDO FROM START');h.CRDO();}
      if(direct)MEM.set(buffer,0x200);B.TXTPTR=saved;h.CHRGOT();
    };
    if(!s.services?.IS_MSX){targets.push(...parseTargetList());read();return;}
    const runner=createMsxStatementRunner(()=>{
      if(done)return null;if(targets.length===64)h.SNERR();
      return createMsxLvalueStep(s,h,target=>{if(target.resolve)target.resolve();targets.push(target);if(h.CHRGOT()!==44){h.expr_require_end();read();done=true;}else h.CHRGET();},{parseFallback:()=>h.expr_parse_symbolic_lvalue()});
    });
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function findNextData(start){let line=B.TXTTAB;while(s.rd16(line)!==0){const next=s.rd16(line),number=s.rd16(word(line+2));let p=word(line+4);if(start>=next){line=next;continue;}if(start>=p)p=start;while(MEM[p]!==0){if(MEM[p]===TOKENS.DATATK)return {p:word(p+1),number};p=word(p+1);}line=next;}return null;}
  function nextMsxData(type){
    let p=B.DATPTR, expecting=p===msxExpectedAt;
    while(MEM[p]===32)p=word(p+1);
    if(p<B.TXTTAB||(!expecting&&(MEM[p]===0||MEM[p]===58))){
      const found=findNextData(p);if(!found)fail(ERROR_CODES.ERROD);
      p=found.p;B.DATLIN=found.number;expecting=true;
      while(MEM[p]===32)p=word(p+1);
    }
    if(MEM[p]===44||(expecting&&(MEM[p]===0||MEM[p]===58))){
      if(MEM[p]===44){B.DATPTR=word(p+1);msxExpectedAt=B.DATPTR;}
      else {B.DATPTR=p;msxExpectedAt=-1;}
      return type===2?new Uint8Array():0;
    }
    const parsed=type===2?parseHostString(p):parseHostNumber(p,true,true);
    if(!parsed){B.CURLIN=B.DATLIN;h.SNERR();}p=parsed.p;
    if(MEM[p]!==44&&MEM[p]!==58&&MEM[p]!==0){B.CURLIN=B.DATLIN;h.SNERR();}
    if(MEM[p]===44){B.DATPTR=word(p+1);msxExpectedAt=B.DATPTR;}
    else {B.DATPTR=p;msxExpectedAt=-1;}
    return parsed.value;
  }
  function nextData(type){if(s.services?.IS_MSX)return nextMsxData(type);let p=B.DATPTR;for(;;){while(MEM[p]===32||MEM[p]===44)p=word(p+1);if(p>=B.TXTTAB&&MEM[p]!==0&&MEM[p]!==58)break;const found=findNextData(p);if(!found)fail(ERROR_CODES.ERROD);p=found.p;B.DATLIN=found.number;}const parsed=type===2?parseHostString(p):parseHostNumber(p);if(!parsed){B.CURLIN=B.DATLIN;h.SNERR();}p=parsed.p;if(MEM[p]!==44&&MEM[p]!==58&&MEM[p]!==0){B.CURLIN=B.DATLIN;h.SNERR();}B.DATPTR=p;return parsed.value;}
  function READF(){
    let done=false;
    const accept=variable=>{
      const {type}=variable,address=variable.resolve?variable.resolve():variable.address,value=nextData(type);
      if(type===2)h.expr_store_string(address,value);else h.expr_store_variable(address,type===1,value);
      if(h.CHRGOT()!==44){h.expr_require_end();done=true;return;}h.CHRGET();
    };
    const runner=createMsxStatementRunner(()=>done?null:
      s.services?.IS_MSX?createMsxLvalueStep(s,h,accept):()=>accept(h.expr_parse_any_lvalue()));
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function FIELD(){
    if(!s.services?.IS_MSX)h.SNERR();
    if(h.CHRGOT()===35)h.CHRGET();let channel,entry,offset=0,length,phase='channel';const fields=[];
    const runner=createMsxStatementRunner(()=>{
      if(phase==='done')return null;
      if(entry && (h.io_channel_random(channel)!==entry || entry.pendingFields!==fields))throw new Error('FIELD: файловый канал изменился во время ожидания INPUT$');
      if(phase==='channel')return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept:value=>{
        channel=channelNumberValue(value,false);entry=h.io_channel_random(channel);
        if(!entry){s.msxNextErrorNumber=h.io_channel_open(channel)?61:59;fileError();}
        expectComma();entry.pendingFields=fields;phase='length';}});
      if(phase==='length')return createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true,stopAtNameAs:true},accept:n=>{
        if(!Number.isFinite(n)||n<0||n>255)h.FCERR();length=Math.trunc(n);
        if(h.CHRGOT()!==65)h.SNERR();h.CHRGET();if(h.CHRGOT()!==83)h.SNERR();h.CHRGET();phase='target';}});
      if(phase==='target')return createMsxLvalueStep(s,h,variable=>{
        if(variable.type!==2)fail(ERROR_CODES.ERRTM);if(offset+length>entry.recordLength){s.msxNextErrorNumber=50;fileError();}
        fields.push({address:variable.resolve?variable.resolve():variable.address,length,offset});offset+=length;
        if(h.CHRGOT()!==44){h.expr_require_end();phase='commit';}else{h.CHRGET();phase='length';}
      });
      return ()=>{entry.fields??=[];for(const field of fields){h.io_field_detach(field.address);entry.fields.push(field);s.msxFieldPreserve=true;
        try{h.expr_store_string(field.address,entry.buffer.slice(field.offset,field.offset+field.length));}finally{s.msxFieldPreserve=false;}}
        phase='done';};
    },{finally(){if(entry?.pendingFields===fields)delete entry.pendingFields;}});
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function randomTransfer(write){
    if(h.CHRGOT()===35)h.CHRGET();let phase='channel',channel,entry,record;
    function accept(value){
      if(phase==='channel'){
        channel=channelNumberValue(value,false);entry=h.io_channel_random(channel);
        if(!entry){s.msxNextErrorNumber=h.io_channel_open(channel)?61:59;fileError();}
        record=entry.lastRecord+1;
        if(h.CHRGOT()===44){h.CHRGET();phase='record';return;}
      } else record=value;
      if(!Number.isFinite(record)||record<1||record>0xffffffff)h.FCERR();record=Math.trunc(record);h.expr_require_end();
      if(h.io_channel_random(channel)!==entry)throw new Error('GET/PUT: файловый канал изменился во время ожидания INPUT$');
      phase='done';transfer();
    }
    function transfer(){
    const offset=(record-1)*entry.recordLength,stream=entry.stream;
    if(typeof stream.seek!=='function'||typeof stream.size!=='function')throw new Error('Random I/O: файловый обработчик не поддерживает позиции');
    if(!write && offset>=stream.size()){s.msxNextErrorNumber=55;fileError();}
    if(!stream.seek(offset))throw new Error('Random I/O: позиция не поддерживается');
    if(write){
      if(typeof stream.writeBytes==='function'){if(stream.writeBytes(entry.buffer)===false){s.msxNextErrorNumber=69;fileError();}}
      else for(const byte of entry.buffer)if(stream.write(byte)===false){s.msxNextErrorNumber=69;fileError();}
    }
    else {
      const bytes=new Uint8Array(entry.recordLength);for(let i=0;i<bytes.length;i++){const value=stream.read();if(value===-1)break;if(value<0)throw new Error('GET: ошибка чтения записи');bytes[i]=value;}entry.buffer.set(bytes);
      entry.bufferPosition=0;entry.pending=null;entry.inputAfterComma=false;entry.readable=true;
      s.msxFieldPreserve=true;
      try { for(const field of entry.fields??[])h.expr_store_string(field.address,entry.buffer.slice(field.offset,field.offset+field.length)); }
      finally { s.msxFieldPreserve=false; }
    }
    entry.lastRecord=record;if(write){entry.bufferPosition=0;entry.pending=null;entry.inputAfterComma=false;}
    }
    const runner=createMsxStatementRunner(()=>phase==='done'?null:
      createMsxArgumentStep(s,h,{kind:'number',options:{allowListSeparators:true},accept}));
    if(!runner.resume())h.msxSuspendStatement(runner);
  }
  function GET(){if(s.services?.IS_MSX)return randomTransfer(false);if(h.CHRGOT()===35){h.CHRGET();const channel=channelNumber(false);expectComma();const {address,type}=h.expr_parse_any_lvalue();if(type!==2)fail(ERROR_CODES.ERRTM);h.expr_require_end();const c=h.io_read_channel_char(channel);if(c < -1)fileError();h.expr_store_string(address,c<0?new Uint8Array():Uint8Array.of(c&255));return;}const {address,type}=h.expr_parse_any_lvalue();if(type!==2)fail(ERROR_CODES.ERRTM);h.expr_require_end();h.expr_store_string(address,Uint8Array.of(h.INCHR()&255));}
  function PUT(){if(!s.services?.IS_MSX)h.SNERR();randomTransfer(true);}
  return {LET,PRINT,LPRINT,PRINTN,CMD,REM,DATA,CLEAR,LOAD,SAVE,OPEN,CLOSE,SYS,DIM,RUN,GOTO,IF_,END,STOP,GOSUB,RETURN_,FOR_,NEXT,ONGOTO,CONT,RESTORE,POKE,FNWAIT,INPUTN,INPUT,LINE_INPUT_FILE,READF,GET,PUT,FIELD};
}
