// Tables from BASIC-M6502-CPORT, Apple configuration, revision 708a87e.
// Copyright (c) Microsoft Corporation. Distributed under MIT license.
// The handler names are resolved explicitly against a provided implementation.
const names = [
  'ENDTK','FORTK','NEXTK','DATATK','INPUTNTK','INPUTK','DIMK','READK',
  'LETK','GOTOTK','RUNK','IFK','RESTOREK','GOSUTK','RETURTK','REMTK',
  'STOPK','ONK','WAITK','LOADTK','SAVETK','DEFK','POKEN','PRINTNTK',
  'PRINTK','CONTK','LISTK','CLEARK','CMDTK','SYSTK','OPENTK','CLOSETK',
  'GETK','SCRATK','TABTK','TOTK','FNTK','SPCTK','THENTK','NOTTK','STEPTK',
  'PLUSTK','MINUTK','MULTK','DIVK','POWK','ANDK','ORK','GREATK','EQULTK','LESSTK',
  'SGNK','INTK','ABSK','USRK','FREK','POSK','SQRK','RNDK','LOGK','EXPK',
  'COSK','SINK','TANK','ATNK','PEEKK','LENK','STRK','VALK','ASCK','CHRK',
  'LEFTK','RIGHTK','MIDK','GOTK'
];
export const TOKENS = Object.freeze(Object.fromEntries(names.map((name, i) => [name, 128 + i])));
export const { ENDTK, DATATK, REMTK, PRINTK, SCRATK, SGNK, CHRK, MIDK, GOTK } = TOKENS;
export const ONEFUN = SGNK, LASNUM = CHRK, LASTTK = GOTK, FIRST_STMT_TK = ENDTK, LAST_STMT_TK = SCRATK;
export const NUM_STMTS = LAST_STMT_TK - FIRST_STMT_TK + 1;
const words = ['END','FOR','NEXT','DATA','INPUT#','INPUT','DIM','READ','LET','GOTO','RUN','IF','RESTORE','GOSUB','RETURN','REM','STOP','ON','WAIT','LOAD','SAVE','DEF','POKE','PRINT#','PRINT','CONT','LIST','CLEAR','CMD','SYS','OPEN','CLOSE','GET','NEW','TAB(','TO','FN','SPC(','THEN','NOT','STEP','+','-','*','/','^','AND','OR','>','=','<','SGN','INT','ABS','USR','FRE','POS','SQR','RND','LOG','EXP','COS','SIN','TAN','ATN','PEEK','LEN','STR$','VAL','ASC','CHR$','LEFT$','RIGHT$','MID$','GO'];
export const RESLST = Object.freeze(words.map((word, i) => Object.freeze({word, token: 128+i})));
export const ERRTXT = Object.freeze(['NF','SN','RG','OD','FC','OV','OM','US','BS','DD','/0','ID','TM','LS','FD','ST','CN','UF']);
export const ERR_MSG = ' ERROR', INTXT_MSG = ' IN ', READY_MSG = '\r\nOK\r\n', BRK_MSG = '\r\nBREAK';
export const ERROR_CODES = Object.freeze(Object.fromEntries(['NF','SN','RG','OD','FC','OV','OM','US','BS','DD','DV0','ID','TM','LS','FD','ST','CN','UF'].map((name,i)=>['ERR'+name,2*i])));
export const OPTAB_NAMES = Object.freeze([[121,'FADDT'],[121,'FSUBT'],[123,'FMULTT'],[123,'FDIVT'],[127,'FPWRT'],[80,'ANDOP'],[70,'OROP'],[125,'NEGOP'],[90,'NOTOP'],[100,'DOREL']].map(([prec,fn])=>Object.freeze({prec,fn})));
export const STMDSP_NAMES = Object.freeze('END FOR_ NEXT DATA INPUTN INPUT DIM READF LET GOTO RUN IF_ RESTORE GOSUB RETURN_ REM STOP ONGOTO FNWAIT LOAD SAVE DEF POKE PRINTN PRINT CONT LIST CLEAR CMD SYS OPEN CLOSE GET SCRATH'.split(' '));
export const FUNDSP_NAMES = Object.freeze('SGN INTF ABSF USRPOK FRE POS SQR RND LOGF EXPF COS SIN TAN ATN PEEK LEN STR VAL ASC CHR LEFT RIGHT MID'.split(' '));
export function tablesInit(handlers) {
  const resolve = name => {
    if (typeof handlers?.[name] !== 'function') throw new TypeError(`Missing BASIC handler: ${name}`);
    return handlers[name];
  };
  if (STMDSP_NAMES.length !== NUM_STMTS || FUNDSP_NAMES.length !== 23 || OPTAB_NAMES.length !== 10 || RESLST.length !== names.length) throw new Error('Invalid BASIC tables');
  return { STMDSP: STMDSP_NAMES.map(resolve), FUNDSP: FUNDSP_NAMES.map(resolve), OPTABV: OPTAB_NAMES.map(({prec,fn})=>({prec,fn:resolve(fn)})) };
}
