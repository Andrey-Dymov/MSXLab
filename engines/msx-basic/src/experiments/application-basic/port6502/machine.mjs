// Composition of the hosted BASIC-M6502 C-port modules. This is not MSX BASIC.
// Routines which have not yet been ported throw when called; none are silently
// replaced with a successful stub. Host I/O and additional handlers are explicit.
import { createState } from './state.mjs';
import {isDirectMode} from './direct-mode.mjs';
import { createIO } from './io.mjs';
import { createStorage } from './storage.mjs';
import { createErrorHandlers } from './errors.mjs';
import { createInitialization } from './init.mjs';
import { createRepl } from './repl.mjs';
import { createStatements } from './stmt.mjs';
import { createDefFunctions } from './deffn.mjs';
import { createMathFunctions } from './mathfn.mjs';
import { createStringFunctions } from './stringfn.mjs';
import { createExpressionFunctions } from './expr.mjs';
import { LIST } from './list.mjs';
import { CRUNCH, BUF } from './crunch.mjs';
import { createMsxEvents } from './msx-events.mjs';
import { createMsxTime } from './msx-time.mjs';
import { createMsxInterval } from './msx-interval.mjs';
import { createMsxMusic } from './msx-music.mjs';
import { createMsxVideo } from './msx-video.mjs';
import { MSX1_BASE_DEFAULTS } from './msx-base.mjs';
import { assignMsxSprite } from './msx-sprite-assignment.mjs';
import { createCharset } from '../charset.mjs';
import { encodeMsxText, decodeMsxText } from '../msx-encoding.mjs';
import { decodeTokenizedProgram } from '../tokenized-program.mjs';
import { writeMsxSourceSubset } from '../tokenized-source-subset.mjs';
import { loadBloadScreen, loadBloadRam, BloadError } from './msx-bload.mjs';
import { createBsaveImage } from './msx-bsave-image.mjs';
import { createMsxSound } from './msx-sound.mjs';
import { createMsxPset } from './msx-pset.mjs';
import { createMsxLine } from './msx-line.mjs';
import { createMsxPaint } from './msx-paint.mjs';
import { createScreenBuffer } from '../screen-buffer.mjs';
import { STMDSP_NAMES, FUNDSP_NAMES, RESLST, TOKENS, ERROR_CODES } from './tables.mjs';
import { createMsxPorts } from './msx-ports.mjs';
import { createMsxMotor } from './msx-motor.mjs';
import { createMsxDiskInfo } from './msx-dskf.mjs';
import { createMsxSectorReader } from './msx-dski.mjs';
import {createMsxStatementRunner,createMsxArgumentStep,createMsxLvalueStep} from './msx-statement-runner.mjs';

class BasicRecovery extends Error { constructor() { super('BASIC returned to READY'); this.name = 'BasicRecovery'; } }

export function createMachine(host = {}) {
  const services = {}, state = createState(services);
  services.msxSuspendStatement = continuation => {
    if(!continuation || typeof continuation.resume!=='function' || typeof continuation.cancel!=='function')throw new TypeError('Expected resumable BASIC statement');
    const frame=state.msxPendingEventStack?.at(-1);
    if(state.msxPendingStatement && state.msxPendingStatement!==frame?.pending && !state.msxPendingCanReplace)throw new Error('A BASIC statement is already suspended');
    state.msxPendingCanReplace=false;
    state.msxPendingStatement=continuation;
  };
  services.msxCancelPendingStatement = () => {
    const continuation=state.msxPendingStatement;
    const frames=state.msxPendingEventStack??[];
    for(const frame of frames)state.msxEvents?.cancelActive(frame.kind,frame.index);
    state.msxPendingStatement=null;
    state.msxPendingEventStack=[];
    state.msxPendingStopEvent=false;
    state.msxPendingCanReplace=false;
    const pending=[...new Set([continuation,...frames.map(frame=>frame.pending)].filter(Boolean))];
    if(pending.length){state.B.OLDTXT=0;let failure;for(const item of pending)try{item.cancel();}catch(error){failure??=error;}if(failure)throw failure;}
  };
  let output = ''; state.textCursor={x:0,y:0};
  const io = createIO(state, {
    ...host,
    writeChar(value) {
      output += String.fromCharCode(value);
      state.msxTextBuffer?.write(value);
      if (host.dialect==='msx') { if(value===13)state.textCursor.x=0; else if(value===10)state.textCursor.y=Math.min(23,state.textCursor.y+1); else if(value>=32)state.textCursor.x=state.B.TRMPOS; }
      host.writeChar?.(value);
    },
    error() { services.ERROR(); },
    recover() { throw new BasicRecovery(); },
    inprt() { services.INPRT(); },
  });
  const storage = createStorage(state);
  Object.assign(services, io, storage);
  const errors = createErrorHandlers(state, {
    releaseChannel() { io.io_end_printer(); io.io_release_channel(); }, crdo: io.CRDO, out: io.outs,
    stkini: storage.STKINI, recover() { throw new BasicRecovery(); }, reportError(info) { host.reportError?.(info); },
  });
  Object.assign(services, errors);
  services.recover = () => { throw new BasicRecovery(); };
  const def = createDefFunctions(state);
  Object.assign(services, def);
  Object.assign(services, createMathFunctions(state));
  const strings = createStringFunctions(state);
  // LEFT/RIGHT/MID are intentionally empty in stringfn; the expression
  // parser handles their argument lists, so never expose them as handlers.
  for (const [name, handler] of Object.entries(strings)) if (!['LEFT', 'RIGHT', 'MID'].includes(name)) services[name] = handler;
  const init = createInitialization(state, { pushByte: state.PSHA, crdo: io.CRDO, reason: storage.REASON, out: io.outs, runc: storage.RUNC });
  Object.assign(services, init);
  const missing = name => () => { throw new Error(`BASIC routine not implemented: ${name}`); };
  const dependencies = new Proxy(services, { get(target, name) { return name in target ? target[name] : missing(String(name)); } });
  if (host.dialect === 'msx') {
    services.IS_MSX = true;
    state.msxPorts = createMsxPorts(host);
    state.msxMotor = createMsxMotor(host);
    state.msxDiskInfo = createMsxDiskInfo(host);
    state.msxSectorReader = createMsxSectorReader(host,state);
    state.msxDefaultInteger = new Uint8Array(26);
    state.msxDefaultString = new Uint8Array(26);
    services.BASIC_WORDS = [{ word: 'SCREEN', token: 0xe0 }, { word: 'CLS', token: 0xe1 }, { word: 'KEYOFF', token: 0xe2 }, { word: 'KEY OFF', token: 0xe2 }, { word: 'KEYON', token: 0xe3 }, { word: 'KEY ON', token: 0xe3 }, { word: 'COLOR', token: 0xe4 }, { word: 'LOCATE', token: 0xe5 }, { word: 'STRIG', token: 0xe6 }, { word: 'SPRITE', token: 0xe7 }, { word: 'OFF', token: 0xe8 }, { word: 'BEEP', token: 0xe9 }, { word: 'PLAY', token: 0xea }, { word: 'VPOKE', token: 0xeb }, { word: 'VPEEK', token: 0xec }, { word: 'VDP', token: 0xed }, { word: 'PUT SPRITE', token: 0xee }, { word: 'PUTSPRITE', token: 0xee }, { word: 'SWAP', token: 0xef }, { word: 'ELSE', token: 0xf0 }, ...RESLST];
    services.BASIC_WORDS.unshift({ word: 'INKEY$', token: 0xf1 });
    services.BASIC_WORDS.unshift({ word: 'LPRINT', token: 0xf7 });
    services.BASIC_WORDS.unshift({ word: 'EOF', token: 0xf2 }, { word: 'LINE INPUT', token: 0xf3 });
    services.BASIC_WORDS.splice(services.BASIC_WORDS.findIndex(item=>item.word==='LINE INPUT')+1,0,{word:'LINE',token:0xcf});
    services.BASIC_WORDS.unshift({ word: 'INPUT$', token: 0xf6 });
    services.BASIC_WORDS.unshift({ word: 'INSTR', token: 0xf4 }, { word: 'STRING$', token: 0xf5 });
    // Delta BASIC extension: SCREENDUMP is not an MSX BASIC 1.0 keyword.
    services.BASIC_WORDS.unshift({ word: 'SCREENDUMP', token: 0xf8 });
    services.BASIC_WORDS.unshift({ word: 'WIDTH', token: 0xf9 });
    services.BASIC_WORDS.unshift({word:'ERROR',token:0xfa},{word:'RESUME',token:0xfb},{word:'ERL',token:0xfd},{word:'ERR',token:0xfc});
    services.BASIC_WORDS.unshift({word:'DEFINT',token:0xfe});
    // Must precede SPRITE: the tokenizer matches the first keyword prefix.
    services.BASIC_WORDS.unshift({word:'SPRITE$',token:0xff});
    services.BASIC_WORDS.unshift({word:'BLOAD',token:0xcb});
    services.BASIC_WORDS.unshift({word:'SOUND',token:0xcc});
    services.BASIC_WORDS.unshift({word:'MOD',token:0xd0});
    services.BASIC_WORDS.unshift({word:'INTERVAL',token:0xd1});
    services.BASIC_WORDS.unshift({word:'PAINT',token:0xd3});
    services.BASIC_WORDS.unshift({word:'POINT',token:0xd4});
    services.BASIC_WORDS.unshift({word:'STICK',token:0xd6});
    services.BASIC_WORDS.unshift({word:'TIME',token:0xd9});
    services.BASIC_WORDS.unshift({word:'CINT',token:0xdf});
    services.BASIC_WORDS.unshift({word:'SPACE$',token:0xd2});
    services.BASIC_WORDS.unshift({word:'HEX$',token:0xdc},{word:'OCT$',token:0xdd},{word:'BIN$',token:0xde});
    services.BASIC_WORDS.unshift({word:'XOR',token:0xd8});
    services.BASIC_WORDS.unshift({word:'CSRLIN',token:0xd7});
    services.BASIC_WORDS.unshift({word:'EQV',token:0xda},{word:'IMP',token:0xdb});
    services.BASIC_WORDS.splice(services.BASIC_WORDS.findIndex(item=>item.word==='COLOR'),0,{word:'KEY',token:0xd5});
    const sound=createMsxSound({services,state,onWrite:event=>host.soundRegister?.(event)});
    state.msxPsg=sound.psg;
    services.msxTrapError = (code, missingOperand) => {
      const number=state.msxNextErrorNumber ?? (missingOperand ? 24 : (['NF','SN','RG','OD','FC','OV','OM','US','BS','DD','/0','ID','TM','LS','FD','ST','CN','UF'].indexOf(code)+1));
      state.msxNextErrorNumber=undefined;
      if (!state.msxErrorHandler || state.msxErrorActive || !state.msxStatement || isDirectMode(state)) return;
      // READ may report a syntax error at the DATA line (CURLIN), while the
      // saved statement remains the READ site for RESUME handling.
      state.msxErrorNumber=number; state.msxErrorLine=state.B.CURLIN;
      state.msxErrorRaw=state.X;
      state.msxErrorSaved={...state.msxStatement}; state.msxErrorActive=true;
      state.B.LINNUM=state.msxErrorHandler; services.FNDLIN();
      if (!state.C) {state.msxErrorActive=false; return;}
      state.SP=state.msxErrorSaved.sp; state.B.TXTPTR=(state.B.LOWTR-1)&65535;
      io.io_release_channel(); throw {msxErrorTrap:true};
    };
    state.colors = [15, 4, 4]; state.functionKeysVisible = true; state.msxFunctionKeys=Array.from({length:10},()=>new Uint8Array());
    const music = createMsxMusic({resolveVariable(name) {
      if(name.includes('(')) {
        // MML strings contain raw characters, unlike tokenized BASIC source;
        // the original rejects operators such as + in a macro subscript.
        if(name.length>250) throw new RangeError('PLAY: ссылка на массив слишком длинная');
        const source=new Uint8Array(65536);
        for(let i=0;i<name.length;i++) source[BUF+i]=name.charCodeAt(i)&127;
        const savedBytes=state.MEM.slice(BUF,BUF+256);
        const savedRegs={}; for(const key of ['A','X','Y','C','Z','N','V','SP']) savedRegs[key]=state[key];
        const savedBasic={}; for(const key of ['TXTPTR','FAC','ARG','VALTYP']) savedBasic[key]=state.B[key];
        try {
          state.MEM.set(source.subarray(BUF,BUF+256),BUF); state.B.TXTPTR=BUF-1; services.CHRGET();
          const {address,type}=services.expr_parse_any_lvalue(); services.expr_require_end();
          const isString=/\$\s*\(/.test(name);
          if((type===2)!==isString) services.SNERR();
          if(isString){const length=state.MEM[address], ptr=state.rd16(address+1);return String.fromCharCode(...state.MEM.slice(ptr,ptr+length));}
          return new DataView(state.MEM.buffer,state.MEM.byteOffset,state.MEM.byteLength).getFloat64(address,true);
        } finally {
          state.MEM.set(savedBytes,BUF); Object.assign(state,savedRegs); Object.assign(state.B,savedBasic);
        }
      }
      const isString=name.endsWith('$'), isInteger=name.endsWith('%'), bare=name.replace(/[$%]$/,'');
      const n0=bare.charCodeAt(0)|(isInteger?128:0), n1=(bare.length>1?bare.charCodeAt(1):0)|(isString?128:0);
      const address=services.expr_variable_by_name(n0,n1,true);
      if(isString){const length=state.MEM[address], ptr=state.rd16(address+1);return String.fromCharCode(...state.MEM.slice(ptr,ptr+length));}
      return new DataView(state.MEM.buffer).getFloat64(address,true);
    }}), video = createMsxVideo();
    state.msxVideo = video;
    state.msxBaseTables=[...MSX1_BASE_DEFAULTS];
    services.msxBaseChanged=()=>host.videoChanged?.(video);
    services.msxCircleChanged = () => host.videoChanged?.(video);
    services.msxDrawChanged = () => host.videoChanged?.(video);
    const pset=createMsxPset({services,state,video,onChange:()=>host.videoChanged?.(video)});
    const line=createMsxLine({services,state,video,onChange:()=>host.videoChanged?.(video)});
    const paint=createMsxPaint({services,state,video,onChange:()=>host.videoChanged?.(video)});
    services.BASIC_WORDS.unshift({word:'PSET',token:0xcd},{word:'PRESET',token:0xce});
    state.msxTextBuffer = createScreenBuffer({video, isTextMode: () => (state.screenMode??0)!==2});
    const charset=createCharset();
    if (host.characterPatterns !== undefined) charset.setTable(host.characterPatterns);
    const defaultFont=charset.bytes();
    video.screenText(0,defaultFont,40);
    const videoValue = (n,low,high) => { if (!Number.isFinite(n)) services.FCERR(); n = Math.trunc(n); if (n < low || n > high) services.FCERR(); return n; };
    // Inspect only: an INPUT$ with a top-level comma is a file read, not a
    // keyboard wait. The ordinary SCREEN/COLOR parser remains untouched.
    const hasKeyboardInput = () => {
      let p=state.B.TXTPTR,depth=0,quoted=false;
      for(let seen=0;seen<65536;seen++,p=(p+1)&65535){
        const c=state.MEM[p];if(c===0||(!quoted&&depth===0&&(c===58||c===0xf0)))break;
        if(c===34){quoted=!quoted;continue;}if(quoted)continue;
        if(c===0xf6){
          let q=(p+1)&65535;while(state.MEM[q]===32||state.MEM[q]===9)q=(q+1)&65535;
          if(state.MEM[q]===40){let nesting=1,inString=false,channel=false;
            for(let n=0;n<65536&&nesting;n++){q=(q+1)&65535;const b=state.MEM[q];if(!b)break;if(b===34){inString=!inString;continue;}if(inString)continue;if(b===40)nesting++;else if(b===41)nesting--;else if(b===44&&nesting===1)channel=true;}
            if(nesting===0&&!channel)return true;
          }
        }
        if(c===40)depth++;else if(c===41)depth--;
      }
      return false;
    };
    const spritePatternIndex = n => videoValue(n,0,(state.spriteSize??0)&2 ? 63 : 255);
    services.msxReadSpritePattern = n => video.readSpritePattern(spritePatternIndex(n),state.spriteSize??0);
    services.msxSpriteAssign = () => assignMsxSprite(state, services, {spritePatternIndex, video, events, host});
    services.msxReadPoint = (x,y,relative) => {
      if ((state.screenMode??0)!==2 || !Number.isFinite(x) || !Number.isFinite(y)) services.FCERR();
      x=Math.trunc(x); y=Math.trunc(y);
      if(x < -32768 || x > 32767 || y < -32768 || y > 32767) {state.X=ERROR_CODES.ERROV;services.ERROR();}
      const prev=state.graphicsCursor??{x:0,y:0};
      if(relative){x=((prev.x+x)<<16)>>16;y=((prev.y+y)<<16)>>16;}
      if(x<0||x>255||y<0||y>191)return -1;
      const offset=((y>>3)*256)+(x&0xf8)+(y&7),bases=video.screen2Bases(),bits=video.read(bases.pattern+offset),attr=video.read(bases.color+offset);
      return (bits&(0x80>>(x&7))) ? attr>>4 : attr&15;
    };
    services.msxReadStick = n => { n=videoValue(n,0,2);const value=host.readStick?.(n)??0;return Number.isInteger(value)&&value>=0&&value<=8?value:0; };
    services.msxReadTrigger = n => { n=videoValue(n,0,4); return host.readTrigger?.(n) ? -1 : 0; };
    services.msxReadVideo = (kind,n) => {
      if (kind === 'vpeek') {
        if (!Number.isFinite(n)) { state.X=ERROR_CODES.ERROV; services.ERROR(); }
        n=Math.trunc(n); if(n < -32768 || n > 32767) { state.X=ERROR_CODES.ERROV; services.ERROR(); }
        return video.read(videoValue(n,0,16383));
      }
      n=videoValue(n,0,8); return n === 8 ? state.MEM[0xf3e7] : video.register(n);
    };
    const events = createMsxEvents();
    state.msxEvents = events;
    const basicTime=createMsxTime(state.MEM);state.msxTime=basicTime;
    const numericStatementArgument = (finish,options={}) => {
      const runner=createMsxStatementRunner([createMsxArgumentStep(state,services,{kind:'number',options,accept(value){
        const previous=state.msxPendingCanReplace;
        if(state.msxPendingStatement)state.msxPendingCanReplace=true;
        try{finish(value);}finally{state.msxPendingCanReplace=previous;}
      }})]);
      if(!runner.resume())services.msxSuspendStatement(runner);
    };
    const stringStatementArgument = (finish,options={}) => {
      const runner=createMsxStatementRunner([createMsxArgumentStep(state,services,{kind:'string',options,
        validateSync(){if(!services.expr_next_is_string()){state.X=ERROR_CODES.ERRTM;services.ERROR();}},
        accept(value){const previous=state.msxPendingCanReplace;if(state.msxPendingStatement)state.msxPendingCanReplace=true;try{finish(value);}finally{state.msxPendingCanReplace=previous;}}
      })]);
      if(!runner.resume())services.msxSuspendStatement(runner);
    };
    services.msxReadTime = () => basicTime.read();
    services.msxWriteTime = () => {
      if (services.CHRGOT() !== TOKENS.EQULTK) services.SNERR();
      services.CHRGET(); numericStatementArgument(value=>{
        services.expr_require_end();
        if (!Number.isFinite(value)) {state.X=ERROR_CODES.ERROV;services.ERROR();}
        basicTime.write(value);
      });
    };
    const interval=createMsxInterval(events);
    state.msxInterval=interval;
    services.msxEventReturn = () => {const event=events.returned(state.SP),stack=state.msxPendingEventStack,frame=stack?.at(-1);if(event&&frame&&event.kind===frame.kind&&event.index===frame.index){stack.pop();state.msxPendingStopEvent=stack.length>0;}};
    services.msxDispatchEvent = ({onlyKind,breakIfUnhandled=false}={}) => {
      const incoming=host.pollEvents?.() ?? [];
      for (const event of incoming) events.signal(event.kind, event.index ?? 0);
      const event = events.next(onlyKind);
      if (!event) {
        if(breakIfUnhandled && incoming.some(item=>item.kind==='stop') && !events.watching('stop')) { io.signalBreak();services.ISCNTC(); }
        return false;
      }
      state.B.LINNUM = event.line; services.FNDLIN();
      if (!state.C) { state.X = ERROR_CODES.ERRUS; services.ERROR(); }
      state.A = 3; services.GETSTK();
      const pushWord = value => { state.PSHA((value >>> 8) & 255); state.PSHA(value & 255); };
      pushWord(state.B.CURLIN); pushWord(state.B.TXTPTR); state.PSHA(TOKENS.GOSUTK);
      event.active = true; event.pending = false; event.frameSP = state.SP;
      state.B.TXTPTR = (state.B.LOWTR - 1) & 65535;
      return event;
    };
    const eventMode = () => {
      const token = services.CHRGOT();
      const mode = token === TOKENS.ONK ? 'on' : token === 0xe8 ? 'off' : token === TOKENS.STOPK ? 'stop' : null;
      if (!mode) services.SNERR();
      services.CHRGET(); services.expr_require_end(); return mode;
    };
    services.msxStopEventMode = () => events.setMode('stop', 0, eventMode());
    services.msxRegisterInterval = () => {
      if (services.CHRGOT() !== TOKENS.EQULTK) services.SNERR();
      services.CHRGET(); numericStatementArgument(raw=>{const value=Math.trunc(raw);
      if (!Number.isFinite(value) || value < -32768 || value > 65535) { state.X=ERROR_CODES.ERROV; services.ERROR(); }
      const period=value & 65535; if (!period) services.FCERR();
      services.msxRegisterEvent('interval'); interval.configure(period);
      },{stopAtOnTarget:true});
    };
    services.msxRegisterEvent = kind => {
      if (services.CHRGOT() !== TOKENS.GOSUTK) services.SNERR();
      services.CHRGET(); let index = 0;
      for (;;) {
        const empty=kind==='key' && services.CHRGOT()===44;
        if (!empty && state.C) services.SNERR();
        if (!empty) services.LINGET();
        events.register(kind, index++, empty ? 0 : state.B.LINNUM);
        if (services.CHRGOT() !== 44) break;
        if (kind === 'sprite' || kind === 'stop' || kind === 'interval' || index >= (kind === 'key' ? 10 : 5)) services.SNERR();
        services.CHRGET();
      }
      services.expr_require_end();
    };
    const clearScreen = () => { output = ''; state.B.TRMPOS = 0; state.textCursor={x:0,y:0}; if(state.screenMode===2)video.clearScreen2(state.colors[0],state.colors[1]); state.msxTextBuffer.clear(); host.clearScreen?.(); host.videoChanged?.(video); };
    services.msxCheckFilePath = path => {
      const error=host.diskPathError?.(path);if(!error)return;
      state.msxNextErrorNumber=error==='invalid_drive'?62:56;state.X=ERROR_CODES.ERRFD;services.ERROR();
    };
    services.msxFiles = (printer=false) => {
      const finish=(value,specified)=>{
      let mask=specified?String.fromCharCode(...value).toUpperCase():'*';
      services.expr_require_end();
      if(typeof host.listFiles!=='function')throw new Error('FILES: каталог файлов недоступен');
      if(/^(?!A:)[A-Z]:/.test(mask)){state.msxNextErrorNumber=62;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      if(mask.startsWith('A:'))mask=mask.slice(2);
      const required=specified && mask.length>0;
      if(mask==='*.*')mask='*'; // MSX-DOS: every file, including names with no extension.
      if(!mask)mask='*';
      const pattern=new RegExp('^'+[...mask].map(c=>c==='*'?'.*':c==='?'?'.':c.replace(/[.*+?^${}()|[\]\\]/g,'\\$&')).join('')+'$','i');
      const names=host.listFiles();if(!Array.isArray(names))throw new Error('FILES: каталог файлов недоступен');
      const selected=names.map(String).filter(name=>pattern.test(name));
      if(required && !selected.length){state.msxNextErrorNumber=53;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      if(printer)io.io_begin_printer();
      try { for(const name of selected){io.outs(name);io.CRDO();} }
      finally { if(printer)io.io_end_printer(); }
      };
      if(services.CHRGOT()!==0 && services.CHRGOT()!==58)stringStatementArgument(value=>finish(value,true));
      else finish(null,false);
    };
    services.msxName = () => {
      stringStatementArgument(sourceBytes=>{const source=String.fromCharCode(...sourceBytes);
      if(services.CHRGOT()!==65)services.SNERR();services.CHRGET();
      if(services.CHRGOT()!==83)services.SNERR();services.CHRGET();
      stringStatementArgument(targetBytes=>{const target=String.fromCharCode(...targetBytes);services.expr_require_end();
      if(typeof host.renameFile!=='function')throw new Error('NAME: переименование файлов недоступно');
      const result=host.renameFile(source,target);
      if(result!=='ok') {state.msxNextErrorNumber=({not_found:53,exists:65,invalid_name:56,invalid_drive:62})[result]??69;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      });
      },{stopAtNameAs:true});
    };
    services.msxKill = () => {
      stringStatementArgument(value=>{
      const pattern=String.fromCharCode(...value);services.expr_require_end();
      if(typeof host.deleteFile!=='function')throw new Error('KILL: удаление файлов недоступно');
      const isOpen=name=>services.io_standard_path_open(name,'wb');
      if(!/[\*?]/.test(pattern) && isOpen(pattern)){state.msxNextErrorNumber=54;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      const result=host.deleteFile(pattern,{isOpen});
      if(result!=='ok') {state.msxNextErrorNumber=({not_found:53,invalid_name:56,invalid_drive:62,open:54})[result]??69;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      });
    };
    services.msxCopy = () => {
      stringStatementArgument(sourceBytes=>{const source=String.fromCharCode(...sourceBytes);if(services.CHRGOT()!==TOKENS.TOTK)services.SNERR();services.CHRGET();
      stringStatementArgument(targetBytes=>{const target=String.fromCharCode(...targetBytes);services.expr_require_end();
      const device=target.trim().toUpperCase();
      const printer=device==='PRN' || device==='LST';
      if(device==='CON' || printer || device==='NUL') {
        const read=host.readProgramFile ?? host.readFile;
        if(typeof read!=='function')throw new Error('COPY: чтение файлов недоступно');
        const data=read(source);if(data==null){state.msxNextErrorNumber=53;state.X=ERROR_CODES.ERRFD;services.ERROR();}
        if(typeof data!=='string' && !(data instanceof Uint8Array))throw new Error('COPY: неподдерживаемые данные файла');
        if(device==='NUL')return;
        if(printer)io.io_begin_printer();
        try {for(let i=0;i<data.length;i++) {const byte=typeof data==='string'?data.charCodeAt(i):data[i];if(byte>255)throw new Error('COPY: файл не является последовательностью байтов');if(byte===26)break;if(printer)io.io_raw_printer_byte(byte);else io.OUTDO(byte);}}
        finally {if(printer)io.io_end_printer();}
        return;
      }
      if(typeof host.copyFile!=='function')throw new Error('COPY: копирование файлов недоступно');
      const result=host.copyFile(source,target);
      if(result!=='ok') {state.msxNextErrorNumber=({not_found:53,exists:65,invalid_name:56,invalid_drive:62})[result]??69;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      });
      },{stopAtCopyTo:true});
    };
    services.msxMerge = () => {
      stringStatementArgument(value=>{
      const path=String.fromCharCode(...value);services.expr_require_end();
      const read=host.readProgramFile ?? host.readFile;
      if(typeof read!=='function')throw new Error('MERGE: чтение файлов недоступно');
      const source=read(path);
      if(source==null){state.msxNextErrorNumber=53;state.X=ERROR_CODES.ERRFD;services.ERROR();}
      const marker=typeof source==='string'?source.charCodeAt(0):source instanceof Uint8Array?source[0]:undefined;
      if(marker===0xfd || marker===0xfe || marker===0xff) {
        state.msxNextErrorNumber=61;state.X=ERROR_CODES.ERRFD;services.ERROR();
      }
      if(typeof source!=='string' && !(source instanceof Uint8Array))throw new Error('MERGE: поддерживается только текстовый BASIC-файл');
      services.LOADBAS(path);
      // MSX Disk BASIC returns to command level after MERGE, including when
      // it was invoked by a running program; its previous instruction pointer
      // may have moved during insertion/replacement of numbered lines.
      if(state.RECOVER_ARMED)services.recover();
      });
    };
    services.msxMaxfiles = () => {
      if(services.CHRGOT()!==TOKENS.EQULTK)services.SNERR();services.CHRGET();
      numericStatementArgument(value=>{
        const maximum=videoValue(value,0,15);services.expr_require_end();
        state.msxMaxFiles=maximum;services.CLEARC();
      });
    };
    services.msxBsave = () => {
      stringStatementArgument(pathBytes=>{
      const path=String.fromCharCode(...pathBytes);services.msxCheckFilePath(path);
      const comma=()=>{if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();};
      const address=(finish,options={})=>numericStatementArgument(value=>finish(videoValue(value,-32768,65535)&65535),options);
      comma();address(start=>{comma();address(end=>{
      let execute=start,screen=false;
      const finish=()=>{
        services.expr_require_end();if(end<start)services.FCERR();
        if(screen && end>=0x4000)throw new Error('BSAVE ,S: диапазон за пределами VRAM пока не поддерживается');
        if(typeof host.writeBinaryFile!=='function')throw new Error('BSAVE: двоичная запись файла недоступна');
        const bytes=createBsaveImage({start,end,execute,readByte:screen?(a=>video.read(a)):(a=>state.MEM[a])});
        if(host.writeBinaryFile(path,bytes)===false)throw new Error('BSAVE: не удалось записать файл');
      };
      if(services.CHRGOT()===44) {
        services.CHRGET();
        if(services.CHRGOT()===83) {
          let p=(state.B.TXTPTR+1)&65535;
          while(state.MEM[p]===32 || state.MEM[p]===9)p=(p+1)&65535;
          if(state.MEM[p]===0 || state.MEM[p]===58) { screen=true;services.CHRGET(); }
        }
        if(!screen) {
          address(value=>{execute=value;
          if(services.CHRGOT()===44) {
            services.CHRGET();if(services.CHRGOT()!==83)services.SNERR();
            services.CHRGET();screen=true;
          }
          finish();},{allowListSeparators:true});return;
        }
      }
      finish();},{allowListSeparators:true});},{allowListSeparators:true});
      },{allowListSeparators:true});
    };
    services.MSX_STATEMENTS = {
      0xfa() {
        numericStatementArgument(value=>{
        const number=videoValue(value,1,255);
        services.expr_require_end();state.msxNextErrorNumber=number;
        // Codes without an equivalent host message retain the exact ERR value
        // when trapped; their unhandled message still needs a dedicated map.
        const raw=number<=13 ? (number-1)*2 : ({15:ERROR_CODES.ERRLS,16:ERROR_CODES.ERRST,17:ERROR_CODES.ERRCN,18:ERROR_CODES.ERRUF})[number];
        state.X=raw ?? ERROR_CODES.ERRFD;services.ERROR();
        });
      },
      0xd9() { services.msxWriteTime(); },
      0xd5() {
        if(services.CHRGOT()===40) {
          services.CHRGET();numericStatementArgument(value=>{const index=videoValue(value,1,10)-1;
          if(services.CHRGOT()!==41)services.SNERR();services.CHRGET();
          events.setMode('key',index,eventMode());},{stopAtRightParen:true});return;
        }
        numericStatementArgument(raw=>{const index=videoValue(raw,1,10)-1;
        if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();
        stringStatementArgument(value=>{services.expr_require_end();
        if(value.length>15)services.FCERR();state.msxFunctionKeys[index]=value.slice();host.setFunctionKey?.(index,value.slice());
        });},{allowListSeparators:true});
      },
      0xd1() { interval.setMode(eventMode()); },
      0xcf() { line.execute(); },
      0xd3() { paint.execute(); },
      0xcd() { pset.execute(); },
      0xce() { pset.execute({preset:true}); },
      0xcc() { sound.execute(); },
      0xcb() {
        stringStatementArgument(pathBytes=>{
        const path=String.fromCharCode(...pathBytes);
        services.msxCheckFilePath(path);
        let mode='', offset=0;
        const finish=()=>{
        services.expr_require_end();
        if (mode==='R') throw new Error('BLOAD ,R: выполнение машинного кода пока не поддерживается');
        try {
          if(mode==='S')loadBloadScreen({path, mode, offset, readFile:host.readProgramFile ?? host.readFile, video});
          else loadBloadRam({path, offset, readFile:host.readProgramFile ?? host.readFile, memory:state.MEM});
        }
        catch(error) {
          if (!(error instanceof BloadError)) throw error;
          if (error.msxErrorNumber===null) throw error;
          state.msxNextErrorNumber=error.msxErrorNumber;
          state.msxNextErrorDetail={kind:error.kind};
          state.X=ERROR_CODES.ERRFD; services.ERROR(); return;
        }
        if(mode==='S')host.videoChanged?.(video);
        };
        if (services.CHRGOT()===44) {
          services.CHRGET(); const parameter=services.CHRGOT();
          if (parameter===83 || parameter===82) {
            mode=String.fromCharCode(parameter); services.CHRGET();
            if (services.CHRGOT()===44) { services.CHRGET();numericStatementArgument(value=>{offset=videoValue(value,-32768,65535);finish();});return; }
          } else {numericStatementArgument(value=>{offset=videoValue(value,-32768,65535);finish();});return;}
        }
        finish();
        },{allowListSeparators:true});
      },
      0xff() { services.msxSpriteAssign(); },
      0xfe() {
        for (;;) {
          let start=services.CHRGOT();
          if (start<65 || start>90) services.SNERR();
          services.CHRGET();
          let end=start;
          if (services.CHRGOT()===TOKENS.MINUTK) {
            services.CHRGET(); end=services.CHRGOT();
            if(end<start || end>90) services.SNERR();
            services.CHRGET();
          }
          for(let letter=start;letter<=end;letter++) {state.msxDefaultInteger[letter-65]=1;state.msxDefaultString[letter-65]=0;}
          if(services.CHRGOT()!==44) { services.expr_require_end(); return; }
          services.CHRGET();
        }
      },
      0xfb() {
        if(!state.msxErrorActive || !state.msxErrorSaved){state.X=ERROR_CODES.ERRCN;services.ERROR();return;}
        const saved=state.msxErrorSaved; let next=false,target=null;
        if(services.CHRGOT()===TOKENS.NEXTK){next=true;services.CHRGET();}
        else if(!state.Z){if(state.C)services.SNERR();services.LINGET();target=state.B.LINNUM;}
        services.expr_require_end();state.msxErrorActive=false;state.SP=saved.sp;state.B.CURLIN=saved.line;
        if(target!==null && target!==0){state.B.LINNUM=target;services.FNDLIN();if(!state.C){state.X=ERROR_CODES.ERRUS;services.ERROR();}state.B.TXTPTR=(state.B.LOWTR-1)&65535;return;}
        let p=saved.ptr;
        if(next){let quoted=false; p=(p+1)&65535;for(let i=0;i<65536;i++,p=(p+1)&65535){const c=state.MEM[p];if(c===34)quoted=!quoted;if(c===0 || (!quoted && c===58))break;}}
        state.B.TXTPTR=p;
      },
      0xf9() {
        numericStatementArgument(value=>{
        const mode=state.screenMode??0, textMode=mode===2?(state.msxLastTextMode??0):mode;
        const width=videoValue(value,1,textMode===0?80:32);
        services.expr_require_end();
        if(textMode===0)state.screen0Width=width;else state.screen1Width=width;
        if(textMode===1) { state.MEM[0xf3af]=width; state.MEM[0xf3b0]=width; }
        if(mode===2)return;
        const previousWidth=state.B.LINWID;
        state.B.LINWID=width;
        state.msxTextBuffer.setWidth(width);
        if ((state.screenMode??0)===0 && (previousWidth>40)!==(width>40)) {
          video.screenText(0,defaultFont,width); host.videoChanged?.(video);
        }
        if ((state.screenMode??0)!==2) video.setTextColumns(width);
        host.setTextWidth?.(width);
        });
      },
      0xf7() { services.LPRINT(); },
      0xf8() {
        services.expr_require_end();
        if (typeof host.printScreen !== 'function') throw new Error('Виртуальный принтер недоступен');
        io.io_mark_printer_changed();
        const mode=state.screenMode??0;
        if(mode===2) host.printScreen({mode,width:256,height:192,pixels:video.pixels()});
        else host.printScreen({mode});
      },
      0xf3() { services.LINE_INPUT_FILE(); },
      0xe0() {
        const applyScreen=args=>{
          const mode=args[0]===undefined?state.screenMode??0:videoValue(args[0],0,255);
          const size=args[1]===undefined?state.spriteSize??0:videoValue(args[1],0,3);
          if(![0,1,2].includes(mode))throw new Error('Поддерживаются SCREEN 0, 1 и 2');
          if(args[2]!==undefined)state.keyClick=videoValue(args[2],0,1);
          state.spriteSize=size;
          if(args[0]!==undefined){
            state.screenMode=mode;state.MEM[0xfcaf]=mode;state.B.LINWID=mode===0?(state.screen0Width??40):mode===1?(state.screen1Width??32):32;
            if(mode===0||mode===1)state.msxLastTextMode=mode;
            if(mode===1){state.MEM[0xf3af]=state.B.LINWID;state.MEM[0xf3b0]=state.B.LINWID;}
            state.msxTextBuffer.setWidth(state.B.LINWID);
            if(mode===2)video.screen2(size,state.colors[0],state.colors[1],state.colors[2]);
            else video.screenText(mode,defaultFont,state.B.LINWID,size,state.colors[2],state.colors[0]);
            clearScreen();host.setScreenMode?.(mode,video);host.setTextWidth?.(state.B.LINWID);
          }else if(args[1]!==undefined&&(state.screenMode===1||state.screenMode===2)){
            video.setSpriteSize(size,state.colors[0]);host.videoChanged?.(video);
          }
        };
        if(!state.Z){
          const args=[];let afterArg=false,done=false;
          const runner=createMsxStatementRunner(()=>{
            if(done)return null;
            if(afterArg)return ()=>{
              if(services.CHRGOT()!==44){services.expr_require_end();applyScreen(args);done=true;return;}
              services.CHRGET();if(state.Z||args.length>=3)services.SNERR();afterArg=false;
            };
            if(services.CHRGOT()===44)return ()=>{args.push(undefined);afterArg=true;};
            return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept(value){args.push(value);afterArg=true;}});
          });
          if(!runner.resume())services.msxSuspendStatement(runner);
          return;
        }
        services.expr_require_end();
        applyScreen([]);
      },
      0xeb() {
        let address;
        const runner=createMsxStatementRunner([
          createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept(value){
            if(!Number.isFinite(value)){state.X=ERROR_CODES.ERROV;services.ERROR();}
            address=Math.trunc(value);if(address < -32768 || address > 32767){state.X=ERROR_CODES.ERROV;services.ERROR();}
            address=videoValue(address,0,16383);
            if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();
          }}),
          createMsxArgumentStep(state,services,{kind:'number',accept(raw){
            const value=videoValue(raw,0,255);services.expr_require_end();
            video.write(address,value);if(events.watching('sprite')&&video.hasSpriteCollision())events.signal('sprite');host.videoChanged?.(video);
          }}),
        ]);
        if(!runner.resume())services.msxSuspendStatement(runner);
      },
      0xef() {
        let a;
        const symbolic={parseFallback:()=>services.expr_parse_symbolic_lvalue()};
        const runner=createMsxStatementRunner([
          createMsxLvalueStep(state,services,value=>{a=value;if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();},symbolic),
          createMsxLvalueStep(state,services,b=>{
            services.expr_require_end();
            if(a.type!==b.type) { state.X=ERROR_CODES.ERRTM; services.ERROR(); }
            // Materialize both targets first: creating a scalar can move arrays.
            a.resolve();b.resolve();const aAddress=a.resolve(),bAddress=b.resolve();
            const length=a.type===2?3:8,temp=state.MEM.slice(aAddress,aAddress+length);
            state.MEM.copyWithin(aAddress,bAddress,bAddress+length);state.MEM.set(temp,bAddress);
          },symbolic),
        ]);
        if(!runner.resume())services.msxSuspendStatement(runner);
      },
      0xee() {
        let sprite,x,y,color,pattern,positionGiven=false,patternGiven=false,relative=false,phase='sprite';
        const runner=createMsxStatementRunner(()=>{
          if(phase==='done')return null;
          if(phase==='position')return ()=>{
            if(services.CHRGOT()===TOKENS.STEPTK){relative=true;services.CHRGET();}
            if(services.CHRGOT()!==40){if(relative)services.SNERR();phase='afterPosition';return;}
            positionGiven=true;services.CHRGET();phase='x';
          };
          if(phase==='afterPosition'||phase==='afterColor')return ()=>{
            if(services.CHRGOT()!==44){phase='finish';return;}
            services.CHRGET();if(state.Z)services.SNERR();phase=phase==='afterPosition'?'color':'pattern';
          };
          if(phase==='color'&&services.CHRGOT()===44)return ()=>{phase='afterColor';};
          if(phase==='finish')return ()=>{services.expr_require_end();video.putSprite(sprite,x,y,color,pattern,{preservePosition:!positionGiven,preservePattern:!patternGiven});if(video.hasSpriteCollision())events.signal('sprite',0);host.videoChanged?.(video);phase='done';};
          const current=phase;
          return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:['sprite','x','color'].includes(current),stopAtRightParen:current==='y'},accept(value){
            if(current==='sprite'){sprite=videoValue(value,0,31);({x,y}=video.spritePosition(sprite));({color,pattern}=video.spriteStyle(sprite));if(services.CHRGOT()===44){services.CHRGET();if(state.Z)services.SNERR();phase='position';}else phase='finish';return;}
            if(current==='x'){x=videoValue(value,-32768,32767);if(services.CHRGOT()!==44)services.SNERR();services.CHRGET();phase='y';return;}
            if(current==='y'){y=videoValue(value,-32768,32767);if(services.CHRGOT()!==41)services.SNERR();services.CHRGET();if(relative){x+=state.graphicsCursor?.x??0;y+=state.graphicsCursor?.y??0;}state.graphicsCursor={x,y};phase='afterPosition';return;}
            if(current==='color'){color=videoValue(value,0,15);phase='afterColor';return;}
            pattern=videoValue(value,0,state.spriteSize&2?63:255);patternGiven=true;phase='finish';
          }});
        });
        if(!runner.resume())services.msxSuspendStatement(runner);
      },
      0xed() {
        if (services.CHRGOT()!==40) services.SNERR(); services.CHRGET();
        numericStatementArgument(regValue=>{const reg=videoValue(regValue,0,7);
        if (services.CHRGOT()!==41) services.SNERR(); services.CHRGET();
        if (services.CHRGOT()!==TOKENS.EQULTK) services.SNERR(); services.CHRGET();
        numericStatementArgument(raw=>{const value=videoValue(raw,0,255); services.expr_require_end();
        video.register(reg,value); if(events.watching('sprite') && video.hasSpriteCollision())events.signal('sprite'); host.videoChanged?.(video);
        });},{stopAtRightParen:true});
      },
      0xe1() { services.expr_require_end(); clearScreen(); },
      0xe9() { services.expr_require_end(); const sound = music.beep(); host.beep?.(sound); },
      0xea() {
        const strings=[];let phase='argument';
        const runner=createMsxStatementRunner(()=>{
          if(phase==='done')return null;
          if(phase==='argument')return ()=>{
            if(strings.length===3)services.SNERR();
            if(services.CHRGOT()===44){strings.push('');phase='separator';return;}
            if(!services.expr_next_is_string())services.SNERR();
            return createMsxArgumentStep(state,services,{kind:'string',options:{allowListSeparators:true},accept:bytes=>{strings.push(String.fromCharCode(...bytes));phase='separator';}})();
          };
          if(phase==='separator')return ()=>{if(services.CHRGOT()!==44){phase='finish';return;}services.CHRGET();if(state.Z)services.SNERR();phase='argument';};
          return ()=>{services.expr_require_end();const notes=music.play(strings);host.playMusic?.(notes);phase='done';};
        });
        if(!runner.resume())services.msxSuspendStatement(runner);
      },
      0xe6() {
        if (services.CHRGOT() !== 40) services.SNERR();
        services.CHRGET(); numericStatementArgument(index=>{
        if (!Number.isInteger(index) || index < 0 || index > 4) services.FCERR();
        if (services.CHRGOT() !== 41) services.SNERR();
        services.CHRGET(); events.setMode('strig', index, eventMode());
        },{stopAtRightParen:true});
      },
      0xe7() { const mode=eventMode(); events.setMode('sprite',0,mode); if(mode!=='off' && (state.screenMode??0)!==0 && video.hasSpriteCollision())events.signal('sprite'); },
      0xe2() { services.expr_require_end(); state.functionKeysVisible = false; host.setFunctionKeysVisible?.(false); },
      0xe3() { services.expr_require_end(); state.functionKeysVisible = true; host.setFunctionKeysVisible?.(true); },
      0xe5() {
        let {x,y}=state.textCursor;let cursor,phase='x';
        if(state.Z)services.SNERR();
        const nextStep=()=>{
            if(phase==='done')return null;
            if(phase==='afterX'||phase==='afterY')return ()=>{
              if(services.CHRGOT()!==44)phase='finish';
              else {services.CHRGET();if(state.Z)services.SNERR();phase=phase==='afterX'?'y':'cursor';}
            };
            if(phase==='finish')return ()=>{
              services.expr_require_end();
              // BIOS POSIT clips coordinates to the configured text area.
              x=Math.min(x,state.B.LINWID-1);y=Math.min(y,23);
              state.B.TRMPOS=x;state.textCursor={x,y};state.cursorVisible=cursor===undefined?state.cursorVisible:cursor!==0;
              state.msxTextBuffer.locate(x,y);host.locate?.(x,y);if(cursor!==undefined)host.setCursorVisible?.(cursor!==0);phase='done';
            };
            if((phase==='x'||phase==='y')&&services.CHRGOT()===44)return ()=>{phase=phase==='x'?'afterX':'afterY';};
            const current=phase;
            return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:current!=='cursor'},accept(raw){
              const value=videoValue(raw,0,255);
              if(current==='x'){x=value;phase='afterX';}
              else if(current==='y'){y=value;phase='afterY';}
              else {cursor=value;phase='finish';}
            }});
        };
        const runner=createMsxStatementRunner(nextStep);
        if(!runner.resume())services.msxSuspendStatement(runner);
      },
      0xe4() {
        const colors = [...state.colors]; let index = 0;
        const applyColors = () => { state.colors=colors; state.MEM.set(colors,0xf3e9); if(state.screenMode===1||state.screenMode===2){video.register(7,colors[2]);host.videoChanged?.(video);} host.setColors?.(...colors); };
        if (state.Z || services.CHRGOT()===58) services.MISSING_OPERAND();
        {
          let afterArg=false,done=false;
          const runner=createMsxStatementRunner(()=>{
            if(done)return null;
            if(afterArg)return ()=>{
              if(services.CHRGOT()!==44){services.expr_require_end();applyColors();done=true;return;}
              if(index>=3){applyColors();services.SNERR();}
              services.CHRGET();
              if(state.Z||services.CHRGOT()===58){if(index===1){services.expr_require_end();applyColors();done=true;return;}services.MISSING_OPERAND();}
              afterArg=false;
            };
            const token=services.CHRGOT();
            if(token===44||token===58||token===0)return ()=>{index++;afterArg=true;};
            return createMsxArgumentStep(state,services,{kind:'number',options:{allowListSeparators:true},accept(value){colors[index]=videoValue(value,0,15)||0;index++;afterArg=true;}});
          });
          if(!runner.resume())services.msxSuspendStatement(runner);
          return;
        }
      },
    };
  }
  services.CRUNCH = () => CRUNCH(state, host.dialect === 'msx' ? { words: services.BASIC_WORDS, caseInsensitive: true } : {});
  const repl = createRepl(state, dependencies);
  Object.assign(services, repl);
  Object.assign(services, createStatements(state, dependencies));
  services.LIST = () => LIST(state, dependencies);
  services.io_read_channel_line = (channel, address, capacity) => {
    if (!Number.isInteger(address) || address < 0 || !Number.isInteger(capacity) || capacity < 0 || address + capacity > state.MEM.length) throw new RangeError('BASIC channel buffer outside memory');
    return io.io_read_channel_line(channel, state.MEM.subarray(address, address + capacity), capacity);
  };
  services.io_read_input_field = (channel,address,capacity,isString) => io.io_read_input_field(channel,state.MEM.subarray(address,address+capacity),isString);
  services.msxReadChannelLine = channel => {
    const bytes = new Uint8Array(256);
    const status = io.io_read_channel_line(channel, bytes, bytes.length);
    const end = bytes.indexOf(0);
    return {status, bytes: bytes.subarray(0, end < 0 ? bytes.length : end)};
  };
  services.msxProgramExists = path => {
    const read=host.readProgramFile ?? host.readFile;
    if(typeof read!=='function')throw new Error('BASIC file reading is not available');
    return read(path)!=null;
  };
  services.LOADBAS = path => {
    const read=host.readProgramFile ?? host.readFile;
    if (typeof read !== 'function') throw new Error('BASIC file reading is not available');
    const source = read(path);
    if(source == null)return false;
    if(host.dialect==='msx'){
      if(typeof source==='string' && [0xfd,0xfe].includes(source.charCodeAt(0)))throw new Error('Unsupported binary BASIC file');
      const binary=source instanceof Uint8Array?source:(typeof source==='string' && source.charCodeAt(0)===255?Uint8Array.from(source,c=>c.charCodeAt(0)):null);
      if(binary?.[0]===255)return repl.LOADBAS(decodeTokenizedProgram(binary).source);
      if(binary) {
        if(binary[0]===0xfd || binary[0]===0xfe)throw new Error('Unsupported binary BASIC file');
        const end=binary.indexOf(0x1a);
        return repl.LOADBAS(decodeMsxText(end<0?binary:binary.subarray(0,end)));
      }
    }
    if(host.dialect==='msx' && typeof source==='string') {
      const raw=source.split('\x1a',1)[0];
      const isBytes=Array.from(raw).every(ch=>ch.charCodeAt(0)<=255);
      return repl.LOADBAS(isBytes?decodeMsxText(Uint8Array.from(raw,ch=>ch.charCodeAt(0))):raw);
    }
    return repl.LOADBAS(source);
  };
  services.msxCload = name => {
    if(typeof host.readTapeProgram!=='function')throw new Error('CLOAD: кассетный источник не подключён');
    const bytes=host.readTapeProgram(name);
    if(bytes==null)throw new Error('CLOAD: программа на кассетном источнике не найдена');
    if(!(bytes instanceof Uint8Array)||bytes[0]!==255)throw new Error('CLOAD: ожидается проверяемый токенизированный BAS с заголовком FF');
    const source=decodeTokenizedProgram(bytes).source;
    for(const line of source.split('\n'))if(encodeMsxText(line).length>255)throw new Error('CLOAD: строка программы длиннее допустимого');
    services.SCRTCH();repl.LOADBAS(source);services.CLEARC();services.recover();
  };
  services.SAVEBAS = (path,{ascii=false}={}) => {
    const write=host.writeProgramFile ?? host.writeFile;
    const text=repl.SAVEBAS();
    if(!ascii && host.dialect==='msx') {
      // Complete validation and serialization before calling the storage host.
      const bytes=writeMsxSourceSubset(text);
      if(typeof host.writeBinaryFile!=='function') throw new Error('SAVE: двоичная запись файла недоступна');
      return host.writeBinaryFile(path,bytes)!==false;
    }
    if (typeof write !== 'function') throw new Error('BASIC file writing is not available');
    if(!ascii)return write(path,text)!==false;
    const bytes=encodeMsxText(text.replace(/\r?\n/g,'\r\n')+'\x1a');
    if(typeof host.writeBinaryFile==='function')return host.writeBinaryFile(path,bytes)!==false;
    return write(path,Array.from(bytes,b=>String.fromCharCode(b)).join(''))!==false;
  };
  Object.assign(services, createExpressionFunctions(state));
  services.STMDSP = STMDSP_NAMES.map(name => (...args) => (services[name] ?? missing(name))(...args));
  services.FUNDSP = FUNDSP_NAMES.map(name => (...args) => (services[name] ?? missing(name))(...args));
  if (host.handlers) Object.assign(services, host.handlers);

  function withRecovery(fn) {
    state.RECOVER_ARMED = true;
    try { return fn(); }
    catch (error) { if (!(error instanceof BasicRecovery)) throw error; }
    finally { state.RECOVER_ARMED = false; }
  }
  return {
    state, services,
    initialize() { return withRecovery(() => { services.msxCancelPendingStatement(); init.INIT(); if(host.dialect==='msx') { state.MEM.set(state.colors,0xf3e9); state.B.LINWID=40; state.screen0Width=40; state.screen1Width=32; state.msxLastTextMode=0; state.msxTextBuffer.clear(); host.setTextBuffer?.(state.msxTextBuffer); host.setScreenMode?.(0,state.msxVideo); host.setTextWidth?.(40); } }); },
    processLine(source, options) { return withRecovery(() => repl.processLine(String(source), options)); },
    loadText(source) { return withRecovery(() => {services.msxCancelPendingStatement();return repl.LOADBAS(source);}); },
    saveText() { return repl.SAVEBAS(); },
    run(options) { return withRecovery(() => repl.autorun(options)); },
    prepareRun() { return withRecovery(() => repl.prepareRun()); },
    runSlice(maxStatements = 1000) { return withRecovery(() => repl.NEWSTT({maxStatements, yieldOnLimit:true})) ?? true; },
    hasPendingStatement() { return !!state.msxPendingStatement; },
    cancelPendingStatement() { services.msxCancelPendingStatement(); },
    ready() { return repl.READY(); },
    getOutput() { return output; },
    clearOutput() { output = ''; },
    registerHandlers(handlers) { Object.assign(services, handlers); },
    signalEvent(kind, index = 0) { if (!state.msxEvents || !['strig', 'sprite', 'stop', 'key'].includes(kind)) throw new Error('Unsupported event'); state.msxEvents.signal(kind, index); },
  };
}
