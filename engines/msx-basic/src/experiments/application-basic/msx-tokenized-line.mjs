// Bounded, ROM-independent MSX BASIC 1 tokenized line decoder.
// Sources: https://www.msx.org/ja/node/6611 and the MSX Red Book token table.
// Input is the tokenized line body, WITHOUT the final zero terminator.
// Invalid numeric encodings and unresolved address references throw.
import {decodeMsxByte} from './msx-encoding.mjs';
import {formatMsxDoubleForDisplay} from './msx-double-display.mjs';

const primary = new Map(Object.entries({
  0x81:'END',0x82:'FOR',0x83:'NEXT',0x84:'DATA',0x85:'INPUT',0x86:'DIM',0x87:'READ',0x88:'LET',0x89:'GOTO',0x8a:'RUN',0x8b:'IF',0x8c:'RESTORE',0x8d:'GOSUB',0x8e:'RETURN',0x8f:'REM',0x90:'STOP',0x91:'PRINT',0x92:'CLEAR',0x93:'LIST',0x94:'NEW',0x95:'ON',0x96:'WAIT',0x97:'DEF',0x98:'POKE',0x99:'CONT',0x9a:'CSAVE',0x9b:'CLOAD',0x9c:'OUT',0x9d:'LPRINT',0x9e:'LLIST',0x9f:'CLS',0xa0:'WIDTH',0xa1:'ELSE',0xa2:'TRON',0xa3:'TROFF',0xa4:'SWAP',0xa5:'ERASE',0xa6:'ERROR',0xa7:'RESUME',0xa8:'DELETE',0xa9:'AUTO',0xaa:'RENUM',0xab:'DEFSTR',0xac:'DEFINT',0xad:'DEFSNG',0xae:'DEFDBL',0xaf:'LINE',0xb0:'OPEN',0xb1:'FIELD',0xb2:'GET',0xb3:'PUT',0xb4:'CLOSE',0xb5:'LOAD',0xb6:'MERGE',0xb7:'FILES',0xb8:'LSET',0xb9:'RSET',0xba:'SAVE',0xbb:'LFILES',0xbc:'CIRCLE',0xbd:'COLOR',0xbe:'DRAW',0xbf:'PAINT',0xc0:'BEEP',0xc1:'PLAY',0xc2:'PSET',0xc3:'PRESET',0xc4:'SOUND',0xc5:'SCREEN',0xc6:'VPOKE',0xc7:'SPRITE',0xc8:'VDP',0xc9:'BASE',0xca:'CALL',0xcb:'TIME',0xcc:'KEY',0xcd:'MAX',0xce:'MOTOR',0xcf:'BLOAD',0xd0:'BSAVE',0xd1:'DSKO$',0xd2:'SET',0xd3:'NAME',0xd4:'KILL',0xd5:'IPL',0xd6:'COPY',0xd7:'CMD',0xd8:'LOCATE',0xd9:'TO',0xda:'THEN',0xdb:'TAB(',0xdc:'STEP',0xdd:'USR',0xde:'FN',0xdf:'SPC(',0xe0:'NOT',0xe1:'ERL',0xe2:'ERR',0xe3:'STRING$',0xe4:'USING',0xe5:'INSTR',0xe7:'VARPTR',0xe8:'CSRLIN',0xe9:'ATTR$',0xea:'DSKI$',0xeb:'OFF',0xec:'INKEY$',0xed:'POINT',0xee:'>',0xef:'=',0xf0:'<',0xf1:'+',0xf2:'-',0xf3:'*',0xf4:'/',0xf5:'^',0xf6:'AND',0xf7:'OR',0xf8:'XOR',0xf9:'EQV',0xfa:'IMP',0xfb:'MOD',0xfc:'\\'
}).map(([key,value])=>[Number(key),value]));
const extended = new Map(Object.entries({
  0x81:'LEFT$',0x82:'RIGHT$',0x83:'MID$',0x84:'SGN',0x85:'INT',0x86:'ABS',0x87:'SQR',0x88:'RND',0x89:'SIN',0x8a:'LOG',0x8b:'EXP',0x8c:'COS',0x8d:'TAN',0x8e:'ATN',0x8f:'FRE',0x90:'INP',0x91:'POS',0x92:'LEN',0x93:'STR$',0x94:'VAL',0x95:'ASC',0x96:'CHR$',0x97:'PEEK',0x98:'VPEEK',0x99:'SPACE$',0x9a:'OCT$',0x9b:'HEX$',0x9c:'LPOS',0x9d:'BIN$',0x9e:'CINT',0x9f:'CSNG',0xa0:'CDBL',0xa1:'FIX',0xa2:'STICK',0xa3:'STRIG',0xa4:'PDL',0xa5:'PAD',0xa6:'DSKF',0xa7:'FPOS',0xa8:'CVI',0xa9:'CVS',0xaa:'CVD',0xab:'EOF',0xac:'LOC',0xad:'LOF',0xae:'MKI$',0xaf:'MKS$',0xb0:'MKD$'
}).map(([key,value])=>[Number(key),value]));

export function decodeMsxTokenizedLine(body, {resolveLinePointer, formatLinePointer, displayDouble=false} = {}) {
  if (!(body instanceof Uint8Array)) throw new TypeError('Expected Uint8Array line body');
  let text='', quoted=false, literal=null;
  const need=(i,n)=>{if(i+n>body.length)throw new RangeError(`Truncated token at ${i-1}`);};
  for(let i=0;i<body.length;) {
    const b=body[i++];
    if(b===0) throw new Error(`Unexpected zero in line body at ${i-1}`);
    if(literal==='rem') { text+=decodeMsxByte(b); continue; }
    if(b===34) {quoted=!quoted;text+='"';continue;}
    if(quoted || literal==='data' || literal==='call') {
      text+=decodeMsxByte(b);
      if(!quoted && b===58) literal=null;
      continue;
    }
    if(b>=0x11 && b<=0x1a) {text+=String(b-0x11);continue;}
    if(b===0x0f) {need(i,1);text+=String(body[i++]);continue;}
    if([0x0b,0x0c,0x0d,0x0e,0x1c].includes(b)) {
      need(i,2);const word=body[i]|body[i+1]<<8;i+=2;
      if(b===0x0b)text+='&O'+word.toString(8).toUpperCase();
      else if(b===0x0c)text+='&H'+word.toString(16).toUpperCase();
      else if(b===0x0d) {
        if(typeof resolveLinePointer==='function') { const line=resolveLinePointer(word);if(!Number.isInteger(line)||line<0||line>65529)throw new Error('Invalid resolved line number');text+=String(line); }
        else if(typeof formatLinePointer==='function') { const rendered=formatLinePointer(word);if(typeof rendered!=='string')throw new TypeError('Expected line pointer display string');text+=rendered; }
        else throw new Error(`Unresolved line pointer $${word.toString(16)}`);
      }
      else if(b===0x1c)text+=String((word<<16)>>16);
      else text+=String(word);
      continue;
    }
    if(b===0x1d || b===0x1f) {
      const count=b===0x1d?4:8;need(i,count);
      // Double can only be rendered for explicit read-only inspection; normal
      // import rejects it until the interpreter supports the # type.
      if(b===0x1f) {
        if(!displayDouble)throw new Error('Unsupported double-precision numeric token $1f');
        text+=formatMsxDoubleForDisplay(body.slice(i,i+8));i+=8;continue;
      }
      const signExponent=body[i++];let digits='';
      for(let j=1;j<count;j++){const v=body[i++], hi=v>>>4,lo=v&15;if(hi>9||lo>9)throw new Error('Invalid BCD mantissa');digits+=`${hi}${lo}`;}
      if(signExponent===0 && /[^0]/.test(digits))throw new Error('Ambiguous zero-flag numeric token');
      if(!/[^0]/.test(digits)){text+='0';continue;}
      const rest=digits.slice(1).replace(/0+$/,'');const exponent=(signExponent&0x7f)-65;
      text+=(signExponent&0x80?'-':'')+digits[0]+(rest?'.'+rest:'')+(exponent?'E'+(exponent>0?'+':'')+exponent:'');
      continue;
    }
    if(b===0xff) {need(i,1);const token=body[i++], name=extended.get(token);if(!name)throw new Error(`Unknown extended token $${token.toString(16)}`);text+=name;continue;}
    if(b>=0x80) {
      const name=primary.get(b);if(!name)throw new Error(`Unknown token $${b.toString(16)}`);
      if(b===0x8f && body[i]===0xe6) {i++;text+="'";literal='rem';continue;}
      text+=name;if(b===0x8f)literal='rem';else if(b===0x84)literal='data';else if(b===0xca)literal='call';
      continue;
    }
    if(b<0x20 && b!==9)throw new Error(`Unsupported control byte $${b.toString(16)}`);
    text+=decodeMsxByte(b);
  }
  return text;
}
