/* JavaScript translation of cport/expr.c, BASIC-M6502-CPORT (MIT).
 * Context: { MEM: Uint8Array, B, A, X, Y, services }. Services implement
 * CHRGOT/CHRGET, REASON, GETSPA, GARBA2, SNERR/ERROR/FCERR/OMERR,
 * OUTSPC/outs, def_eval_call and FUNDSP. Error callbacks must throw.
 * expr_parse_any_lvalue/lvalue return objects instead of C output pointers;
 * string values are Uint8Array. Doubles use little-endian host representation.
 * C strtod/printf are approximated in c-number.mjs, edge cases unverified.
 */
import { strtod, formatGeneral } from './c-number.mjs';
import { TOKENS } from './tables.mjs';
import { formatMsxNumber } from './msx-number-format.mjs';
import { msxCint } from './msx-cint.mjs';
import { msxSpace } from './msx-string-functions.mjs';
import { msxMks } from './msx-mks.mjs';
import { msxCvs } from './msx-cvs.mjs';
import { msxMkd } from './msx-mkd.mjs';
import { msxCvd } from './msx-cvd.mjs';
import { isMsxBase, MSX1_BASE_DEFAULTS } from './msx-base.mjs';
import {createMsxKeyboardInput} from './msx-keyboard-input.mjs';
import {compileMsxNumericFrames} from './msx-numeric-frame-parser.mjs';
import {createMsxStatementRunner,createMsxArgumentStep} from './msx-statement-runner.mjs';

export function createExpressionFunctions(ctx) {
  const { MEM, B, services: s } = ctx;
  const T = { FN:164, NOT:167, PLUS:169, MINUS:170, MUL:171, DIV:172, POW:173, AND:174, OR:175,
    GT:176, EQ:177, LT:178, ONEFUN:179, FRE:183, LEN:194, STR:195, VAL:196, ASC:197, CHR:198, LEFT:199, RIGHT:200, MID:201 };
  const E = { OV:10, BS:16, DD:18, DV0:20, TM:24, LS:26, ST:30 };
  const u16 = n => n & 0xffff;
  const cur = () => s.CHRGOT();
  const take = () => { const c = cur(); s.CHRGET(); return c; };
  const err = code => { ctx.X = code; s.ERROR(); throw new Error('ERROR callback returned'); };
  const syntax = () => { s.SNERR(); throw new Error('SNERR callback returned'); };
  const fc = () => { s.FCERR(); throw new Error('FCERR callback returned'); };
  const om = () => { s.OMERR(); throw new Error('OMERR callback returned'); };
  const isNameChar = c => (c >= 65 && c <= 90) || (c >= 48 && c <= 57);
  const read16 = p => MEM[u16(p)] | (MEM[u16(p + 1)] << 8);
  const write16 = (p,v) => { MEM[u16(p)] = v & 255; MEM[u16(p+1)] = (v >>> 8) & 255; };
  const view = new DataView(MEM.buffer, MEM.byteOffset, MEM.byteLength);
  const readDouble = p => view.getFloat64(p, true);
  const writeDouble = (p,v) => view.setFloat64(p, v, true);
  function arrayIndex(value) {
    if (!s.IS_MSX) { if (!Number.isFinite(value)||value<0||value>32767) err(E.BS); return Math.trunc(value); }
    if (!Number.isFinite(value)) err(E.OV);
    const n=Math.trunc(value);
    if(n < -32768 || n > 32767) err(E.OV);
    if(n < 0) fc();
    return n;
  }
  function integerValue(v) { if (!Number.isFinite(v) || v < -32768 || v > 32767) { if(s.IS_MSX) err(E.OV); fc(); } return Math.trunc(v); }
  function findVariable(n0, n1, create) {
    for (let p = B.VARTAB; p < B.ARYTAB; p = u16(p + 10)) if (MEM[p] === n0 && MEM[u16(p+1)] === n1) return u16(p+2);
    if (!create) return 0;
    const newend = u16(B.STREND + 10); ctx.A = newend & 255; ctx.Y = newend >>> 8; s.REASON();
    for (let p = B.STREND; p > B.ARYTAB;) { p--; MEM[u16(p+10)] = MEM[p]; }
    if(s.IS_MSX)s.io_field_move?.(B.ARYTAB,B.STREND,10);
    const entry = B.ARYTAB; MEM.fill(0, entry, entry+10); MEM[entry] = n0; MEM[u16(entry+1)] = n1;
    B.ARYTAB = u16(B.ARYTAB+10); B.STREND = newend; return u16(entry+2);
  }
  function parseName() {
    let c = cur(); if (c < 65 || c > 90) syntax();
    let n0 = c, n1 = 0; s.CHRGET(); c = cur();
    if (isNameChar(c)) { n1 = c; s.CHRGET(); while (isNameChar(cur())) s.CHRGET(); }
    let type = 0;
    if (cur() === 37) { type = 1; n0 |= 0x80; s.CHRGET(); }
    else if (cur() === 36) { type = 2; n1 |= 0x80; s.CHRGET(); }
    else if (s.IS_MSX && ctx.msxDefaultString?.[n0 - 65]) { type = 2; n1 |= 0x80; }
    else if (s.IS_MSX && ctx.msxDefaultInteger?.[n0 - 65]) { type = 1; n0 |= 0x80; }
    return { n0,n1,type };
  }
  function findArray(n0,n1) {
    for (let p = B.ARYTAB; p < B.STREND;) {
      if (MEM[p] === n0 && MEM[u16(p+1)] === n1) return p;
      const size = read16(u16(p+2)); if (size < 5 || size > u16(B.STREND-p)) om(); p = u16(p+size);
    }
    return 0;
  }
  function createArray(n0,n1,extents) {
    if (findArray(n0,n1)) err(E.DD);
    if (extents.length < 1 || extents.length > (s.IS_MSX?255:16)) err(E.BS);
    let elements = 1;
    for (const extent of extents) { if (!extent || elements > 65535 / extent) om(); elements *= extent; }
    const total = 5 + 2*extents.length + elements * ((n1 & 0x80) ? 3 : 8);
    if (total > 65535 || B.STREND + total > 65535) om();
    const newend = u16(B.STREND + total); ctx.A = newend & 255; ctx.Y = newend >>> 8; s.REASON();
    const p = B.STREND; MEM.fill(0,p,p+total); MEM[p]=n0; MEM[u16(p+1)]=n1; write16(p+2,total); MEM[u16(p+4)]=extents.length;
    extents.forEach((v,i)=>write16(p+5+2*i,v)); B.STREND = newend; return p;
  }
  function arrayElement(n0,n1,createDefault,captureIndices=null) {
    const indices = []; if (cur() !== 40) syntax(); s.CHRGET();
    for (;;) {
      if (indices.length === (s.IS_MSX?255:16)) err(E.BS); const v = parseOr();
      indices.push(arrayIndex(v));
      const c = cur(); if (c === 41) { s.CHRGET(); break; } if (c !== 44) syntax(); s.CHRGET();
    }
    if(captureIndices)captureIndices.push(...indices);
    return arrayAddress(n0,n1,indices,createDefault);
  }
  function arrayAddress(n0,n1,indices,createDefault) {
    let array = findArray(n0,n1);
    if (!array) { if (!createDefault) err(E.BS); array = createArray(n0,n1,indices.map(()=>11)); }
    const ndims = MEM[u16(array+4)]; if (indices.length !== ndims) err(E.BS);
    let linear = 0;
    for (let i=0;i<ndims;i++) { const extent = read16(u16(array+5+2*i)); if (indices[i]>=extent) err(E.BS); linear=linear*extent+indices[i]; }
    return u16(array+5+2*ndims+linear*((n1&0x80)?3:8));
  }
  function exprParseAnyLvalue() {
    const {n0,n1,type}=parseName(); return { address: cur()===40 ? arrayElement(n0,n1,true) : findVariable(n0,n1,true), type };
  }
  function exprParseSymbolicLvalue() {
    const {n0,n1,type}=parseName();
    if(cur()===40){const indices=[];const address=arrayElement(n0,n1,true,indices);return {address,type,resolve:()=>arrayAddress(n0,n1,indices,true)};}
    const address=findVariable(n0,n1,true);return {address,type,resolve:()=>findVariable(n0,n1,true)};
  }
  // Only opt in for an array target whose index contains keyboard INPUT$.
  // The target is symbolic: no array address is retained across an await.
    // Follow statically named FN bodies without evaluating arguments or touching
    // interpreter state. A visited set bounds direct and mutual recursion.
    const containsKeyboardFn=(source,visited)=>{
      let quoted=false;
      for(let i=0;i<source.length;i++){
        const c=source[i];if(c===34){quoted=!quoted;continue;}if(quoted)continue;
        if(c===0xf6){let j=i+1;while(source[j]===32||source[j]===9)j++;if(source[j]!==40)continue;
          let level=1,inner=false,channel=false;for(j++;j<source.length&&level;j++){const b=source[j];if(b===34){inner=!inner;continue;}if(inner)continue;if(b===40)level++;else if(b===41)level--;else if(b===44&&level===1)channel=true;}
          if(level===0&&!channel)return true;
        }
        if(c!==T.FN)continue;
        let j=i+1;while(source[j]===32||source[j]===9)j++;const first=source[j++];if(first<65||first>90)continue;
        let second=0;if(isNameChar(source[j])){second=source[j++];while(isNameChar(source[j]))j++;}
        const key=`${first},${second}`;if(visited.has(key))continue;
        const def=s.def_get_definition?.(first,second);if(!def)continue;
        visited.add(key);const body=[];let q=def.expression,inside=false;
        for(let n=0;n<65536;n++,q=u16(q+1)){const b=MEM[q];if(!b||(!inside&&b===58))break;body.push(b);if(b===34)inside=!inside;}
        if(containsKeyboardFn(body,visited))return true;
      }
      return false;
    };

  function exprTryKeyboardLvalue() {
    if(!s.IS_MSX)return null;
    cur();let p=B.TXTPTR;
    if(!isNameChar(MEM[p]) || MEM[p]<65 || MEM[p]>90)return null;
    do{p=u16(p+1);}while(isNameChar(MEM[p]));
    if(MEM[p]===37||MEM[p]===36)p=u16(p+1);
    while(MEM[p]===32||MEM[p]===9)p=u16(p+1);
    if(MEM[p]!==40)return null;
    const raw=[];let depth=1,quoted=false;p=u16(p+1);
    for(let seen=0;seen<65536&&depth;seen++,p=u16(p+1)) {
      const c=MEM[p];if(c===0)return null;
      if(c===34){quoted=!quoted;raw.push(c);continue;}
      if(!quoted){if(c===40)depth++;else if(c===41){depth--;if(!depth)break;}}
      raw.push(c);
    }
    if(depth!==0||quoted)return null;
    let keyboard=false,inQuote=false;
    for(let i=0;i<raw.length;i++) {
      if(raw[i]===34){inQuote=!inQuote;continue;}if(inQuote||raw[i]!==0xf6)continue;
      let j=i+1;while(raw[j]===32||raw[j]===9)j++;if(raw[j]!==40)continue;
      let nested=1,innerQuote=false,channel=false;
      for(j++;j<raw.length&&nested;j++){const c=raw[j];if(c===34){innerQuote=!innerQuote;continue;}if(innerQuote)continue;if(c===40)nested++;else if(c===41)nested--;else if(c===44&&nested===1)channel=true;}
      if(!nested&&!channel)keyboard=true;
    }
    if(!keyboard&&!containsKeyboardFn(raw,new Set()))return null;
    const {n0,n1,type}=parseName();if(cur()!==40)syntax();s.CHRGET();
    const indices=[];let waiting=null,cancelled=false;
    return {
      resume() {
        if(cancelled)throw new Error('BASIC lvalue continuation cancelled');
        for(;;) {
          if(waiting){const result=waiting.resume();if(!result.done)return {done:false};indices.push(arrayIndex(result.value));waiting=null;}
          else {
            if(indices.length>=255)err(E.BS);
            waiting=exprTryNumericKeyboardInput({allowListSeparators:true,stopAtRightParen:true});
            if(waiting)continue;
            indices.push(arrayIndex(parseOr()));
          }
          const c=cur();if(c===44){s.CHRGET();continue;}if(c!==41)syntax();s.CHRGET();
          const captured=indices.slice();
          return {done:true,value:{type,resolve:()=>arrayAddress(n0,n1,captured,true)}};
        }
      },
      cancel(){cancelled=true;waiting?.cancel();waiting=null;indices.length=0;},
    };
  }
  function parseVariable() { const {address,type}=exprParseAnyLvalue(); if (type===2) err(E.TM); return {address,integer:type===1}; }
  function loadVariable() { const {address}=parseVariable(); return address ? readDouble(address) : 0; }
  function exprStoreVariable(p,integer,v) { if(integer) { if(s.IS_MSX)v=Math.trunc(v);if(!Number.isFinite(v)||v < -32768||v>32767){if(s.IS_MSX)err(E.OV);fc();}v=Math.trunc(v); } writeDouble(p,v); }
  function exprRequireEnd() { const c=cur(); if(c!==0 && c!==58 && !(s.IS_MSX && c===0xf0)) syntax(); }
  function exprDimArrays() {
    if(s.IS_MSX){
      let name=null,extents=[],done=false;
      const accept=value=>{
        const n=arrayIndex(value);if(n>=32767)err(E.BS);extents.push(n+1);
        const c=cur();if(c===41){s.CHRGET();createArray(name.n0,name.n1,extents);name=null;if(cur()!==44){exprRequireEnd();done=true;return;}s.CHRGET();}
        else {if(c!==44)syntax();s.CHRGET();}
      };
      const runner=createMsxStatementRunner(()=>{
        if(done)return null;
        if(!name){name=parseName();if(cur()!==40)syntax();s.CHRGET();extents=[];}
        if(extents.length===255)err(E.BS);
        return createMsxArgumentStep(ctx,s,{kind:'number',options:{allowListSeparators:true,stopAtRightParen:true},accept});
      });
      if(!runner.resume())s.msxSuspendStatement(runner);
      return;
    }
    for (;;) {
      const {n0,n1}=parseName(); if(cur()!==40) syntax(); s.CHRGET(); const extents=[];
      for (;;) { if(extents.length===(s.IS_MSX?255:16)) err(E.BS); const n=arrayIndex(parseOr()); if(n>=32767) err(E.BS); extents.push(n+1);
        const c=cur(); if(c===41) { s.CHRGET(); break; } if(c!==44) syntax(); s.CHRGET(); }
      createArray(n0,n1,extents); if(cur()!==44) { exprRequireEnd(); return; } s.CHRGET();
    }
  }
  function isMkiFunction() {
    if(!s.IS_MSX || cur()!==77 || MEM[u16(B.TXTPTR+1)]!==75 || MEM[u16(B.TXTPTR+2)]!==73 || MEM[u16(B.TXTPTR+3)]!==36) return false;
    let p=u16(B.TXTPTR+4);while(MEM[p]===32||MEM[p]===9)p=u16(p+1);return MEM[p]===40;
  }
  function isMksFunction() {
    if(!s.IS_MSX || cur()!==77 || MEM[u16(B.TXTPTR+1)]!==75 || MEM[u16(B.TXTPTR+2)]!==83 || MEM[u16(B.TXTPTR+3)]!==36) return false;
    let p=u16(B.TXTPTR+4);while(MEM[p]===32||MEM[p]===9)p=u16(p+1);return MEM[p]===40;
  }
  function isMkdFunction() {
    if(!s.IS_MSX || cur()!==77 || MEM[u16(B.TXTPTR+1)]!==75 || MEM[u16(B.TXTPTR+2)]!==68 || MEM[u16(B.TXTPTR+3)]!==36) return false;
    let p=u16(B.TXTPTR+4);while(MEM[p]===32||MEM[p]===9)p=u16(p+1);return MEM[p]===40;
  }
  function isDskiFunction() {
    if(!s.IS_MSX || cur()!==68 || MEM[u16(B.TXTPTR+1)]!==83 || MEM[u16(B.TXTPTR+2)]!==75 || MEM[u16(B.TXTPTR+3)]!==73 || MEM[u16(B.TXTPTR+4)]!==36) return false;
    let p=u16(B.TXTPTR+5);while(MEM[p]===32||MEM[p]===9)p=u16(p+1);return MEM[p]===40;
  }
  // The unextended MSX1 ROM rejects the observed ATTR$ calls with error 5.
  function isAttrFunction() {
    if(!s.IS_MSX || cur()!==65 || ![84,84,82,36].every((v,i)=>MEM[u16(B.TXTPTR+1+i)]===v)) return false;
    let p=u16(B.TXTPTR+5);while(MEM[p]===32||MEM[p]===9)p=u16(p+1);return MEM[p]===40;
  }
  function exprNextIsString() {
    if(isMkiFunction() || isMksFunction() || isMkdFunction() || isDskiFunction() || isAttrFunction()) return true;
    const c=cur(); if(c===34 || [T.STR,T.CHR,T.LEFT,T.RIGHT,T.MID].includes(c) || (s.IS_MSX && (c===0xf1 || c===0xf5 || c===0xf6 || c===0xff || c===0xd2 || c===0xdc || c===0xdd || c===0xde))) return true;
    if(c<65||c>90) return false; let p=u16(B.TXTPTR+1);
    if(isNameChar(MEM[p])) { p=u16(p+1); while(isNameChar(MEM[p])) p=u16(p+1); }
    if(MEM[p]===36)return true;
    if(MEM[p]===37 || MEM[p]===33 || MEM[p]===35)return false;
    return !!(s.IS_MSX && ctx.msxDefaultString?.[c-65]);
  }
  // PRINT must evaluate comparisons and numeric operators as expressions,
  // without evaluating a potentially stateful string function twice.
  function exprStringHasRelation() {
    let p=B.TXTPTR, depth=0, quoted=false;
    for(let i=0;i<65536;i++,p=u16(p+1)) {
      const c=MEM[p];
      if(c===0) return false;
      if(c===34) {quoted=!quoted;continue;}
      if(quoted)continue;
      if(c===40){depth++;continue;}
      if(c===41){if(depth===0)return false;depth--;continue;}
      if(depth===0) {
        if([T.GT,T.EQ,T.LT,T.MINUS,T.MUL,T.DIV,T.POW,T.AND,T.OR,92,0xd0,0xd8,0xda,0xdb].includes(c))return true;
        if(c===44||c===59||c===58||(s.IS_MSX&&c===0xf0))return false;
      }
    }
    return false;
  }
  function stringFromDescriptor(d) { const len=MEM[d], address=read16(u16(d+1)); return MEM.slice(address,address+len); }
  function exprStoreString(d,value) {
    if(s.IS_MSX && !ctx.msxFieldPreserve)s.io_field_detach?.(d);
    if(value.length===0) { MEM[d]=0; write16(u16(d+1),0); return; }
    ctx.A=value.length; s.GETSPA(); MEM.set(value,B.FRESPC); MEM[d]=value.length; write16(u16(d+1),B.FRESPC);
  }
  function expectClose() { if(cur()!==41) syntax(); s.CHRGET(); }
  function evalStringNumeric(token,value) {
    if(token===T.CHR) {const n=s.IS_MSX?Math.trunc(value):value;if(!Number.isFinite(n)||n<0||n>255)fc();return Uint8Array.of(Math.trunc(n));}
    if(token===0xd2) {const n=Math.trunc(value);if(!Number.isFinite(n)||n<0||n>255)fc();return msxSpace(n);}
    return Uint8Array.from(`${value>=0?' ':''}${s.IS_MSX?formatMsxNumber(value):formatGeneral(value)}`,ch=>ch.charCodeAt(0));
  }
  function evalStringRepeat(count,value) {
    count=Math.trunc(count);if(!Number.isFinite(count)||count<0||count>255)fc();
    let code;if(value instanceof Uint8Array){if(!value.length)fc();code=value[0];}
    else {code=Math.trunc(value);if(!Number.isFinite(code)||code<0||code>255)fc();}
    return new Uint8Array(count).fill(code);
  }
  function evalStringPacked(kind,number) {
    if(kind==='MKI$'){const n=Math.trunc(number);if(!Number.isFinite(n)||n< -32768||n>32767)err(E.OV);return Uint8Array.of(n&255,(n>>8)&255);}
    try{return kind==='MKS$'?msxMks(number):msxMkd(number);}catch(error){if(error instanceof RangeError)err(E.OV);throw error;}
  }
  function evalStringRadix(token,value) {
    if(!Number.isFinite(value))err(E.OV);let n=Math.trunc(value);if(n< -32768||n>65535)err(E.OV);
    // MSX BASIC stores these values with six significant decimal digits and
    // converts the upper unsigned half through a negative signed integer.
    if(value>32767 && value<65536)n=Math.trunc(Number(value.toPrecision(6))-65536);
    const base=token===0xdc?16:token===0xdd?8:2;return Uint8Array.from((n&65535).toString(base).toUpperCase(),ch=>ch.charCodeAt(0));
  }
  function evalDski(drive,sector) {
    if(!Number.isFinite(drive)||Math.trunc(drive)<0||Math.trunc(drive)>8){ctx.msxNextErrorNumber=62;err(28);}
    if(!Number.isFinite(sector)||sector< -32768||sector>65535)fc();
    return ctx.msxSectorReader.read(Math.trunc(drive),Math.trunc(sector)&65535);
  }
  function parseStringTerm() {
    const c=cur();
    if(isAttrFunction()) fc();
    if(isDskiFunction()) {
      for(let i=0;i<6;i++)s.CHRGET();
      const drive=parseOr();if(cur()!==44)syntax();s.CHRGET();const sector=parseOr();expectClose();
      return evalDski(drive,sector);
    }
    if(isMkdFunction()) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const number=parseOr();expectClose();
      return evalStringPacked('MKD$',number);
    }
    if(isMksFunction()) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const number=parseOr();expectClose();
      return evalStringPacked('MKS$',number);
    }
    if(isMkiFunction()) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const number=Math.trunc(parseOr());expectClose();
      return evalStringPacked('MKI$',number);
    }
    if(s.IS_MSX && (c===0xdc || c===0xdd || c===0xde)) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const value=parseOr(); expectClose();
      return evalStringRadix(c,value);
    }
    if(s.IS_MSX && c===0xd2) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const value=Math.trunc(parseOr()); expectClose();
      return evalStringNumeric(0xd2,value);
    }
    if(s.IS_MSX && c===0xff) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const index=parseOr(); expectClose();
      return s.msxReadSpritePattern(index);
    }
    if(s.IS_MSX && c===0xf1) { take(); const key=s.io_read_key(); return key<0 ? new Uint8Array(0) : Uint8Array.of(key); }
    if(s.IS_MSX && c===0xf6) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const count=Math.trunc(parseOr());
      if(!Number.isFinite(count)||count<1||count>255) fc();
      if(cur()!==44) syntax(); s.CHRGET();
      if(cur()===35) s.CHRGET(); const channelValue=parseOr(); expectClose();
      return evalFileInput(count,channelValue);
    }
    if(s.IS_MSX && c===0xf5) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const count=Math.trunc(parseOr());
      if(!Number.isFinite(count)||count<0||count>255) fc();
      if(cur()!==44) syntax(); s.CHRGET(); let value;
      if(exprNextIsString()){value=parseStringExpression();if(!value.length)fc();}
      else {value=Math.trunc(parseOr());if(!Number.isFinite(value)||value<0||value>255)fc();}
      expectClose(); return evalStringRepeat(count,value);
    }
    if(c===34) {
      if (s.IS_MSX) B.TXTPTR=u16(B.TXTPTR+1); else s.CHRGET(); const data=[]; let value;
      while((value=MEM[B.TXTPTR])!==0 && value!==34) { if(data.length===255) err(E.LS); data.push(value); B.TXTPTR=u16(B.TXTPTR+1); }
      if(value===34) B.TXTPTR=u16(B.TXTPTR+1); s.CHRGOT(); return Uint8Array.from(data);
    }
    if(c>=65&&c<=90) { const {address,type}=exprParseAnyLvalue(); if(type!==2) err(E.TM); return stringFromDescriptor(address); }
    if(c===T.STR||c===T.CHR) {
      const token=take(); if(cur()!==40) syntax(); s.CHRGET(); const value=parseOr(); expectClose();
      return evalStringNumeric(token,value);
    }
    if(c===T.LEFT||c===T.RIGHT||c===T.MID) {
      const token=take(); if(cur()!==40) syntax(); s.CHRGET(); const source=parseStringExpression(); if(cur()!==44) syntax(); s.CHRGET();
      const firstValue=parseOr(), checked=s.IS_MSX?Math.trunc(firstValue):firstValue; if(!Number.isFinite(checked)||checked<0||checked>255) fc(); const first=Math.trunc(checked);
      let amount=255; if(token===T.MID&&cur()===44) { s.CHRGET(); const value=parseOr(),n=s.IS_MSX?Math.trunc(value):value; if(!Number.isFinite(n)||n<0||n>255) fc(); amount=Math.trunc(n); }
      expectClose(); let offset=0,length=0;
      if(token===T.LEFT) length=Math.min(first,source.length);
      else if(token===T.RIGHT) { length=Math.min(first,source.length); offset=source.length-length; }
      else { if(first===0) fc(); offset=first-1; if(offset<source.length) length=Math.min(source.length-offset,amount); }
      return source.slice(offset,offset+length);
    }
    err(E.TM);
  }
  function parseStringExpression() {
    let result=parseStringTerm(), temporaries=0;
    while(cur()===T.PLUS) {
      if(!s.IS_MSX && temporaries++>=3) err(E.ST); s.CHRGET(); if(s.IS_MSX&&!exprNextIsString()){parseUnary();err(E.TM);} const rhs=parseStringTerm(); if(result.length+rhs.length>255) err(E.LS);
      const out=new Uint8Array(result.length+rhs.length); out.set(result); out.set(rhs,result.length); result=out;
    }
    return result;
  }
  function exprStringValue() { B.VALTYP=255; return parseStringExpression(); }
  function evalVal(text) {
    const nul=text.indexOf(0); const value=String.fromCharCode(...text.slice(0,nul<0?text.length:nul));
    if(s.IS_MSX && /^\s*&/.test(value)) {
      const prefix=/^\s*&([HhBbOo])/.exec(value);if(!prefix)syntax();
      const kind=prefix[1].toUpperCase(),rest=value.slice(prefix[0].length);
      const digits=(kind==='B'?/^[01]+/:kind==='O'?/^[0-7]+/:/^[0-9A-Fa-f]+/).exec(rest)?.[0];
      if(!digits)return 0;const n=parseInt(digits,kind==='B'?2:kind==='O'?8:16);
      if(n>65535)err(E.OV);return n>32767?n-65536:n;
    }
    if(s.IS_MSX) {
      const numeric=value.replace(/ /g,'').replace(/^([+-]?(?:\d+(?:\.\d*)?|\.\d+))[dD](?=[+-]?\d)/,'$1E');
      const decimal=/^[+-]?(?:\d+(?:\.\d*)?|\.\d+)(?:[eE][+-]?\d+)?/.exec(numeric);
      if(!decimal)return 0;const parsed=Number(decimal[0]);if(!Number.isFinite(parsed))err(E.OV);return parsed;
    }
    const parsed=strtod(value);if(parsed.end===0)return 0;let end=parsed.end;while(value[end]===' ')end++;return end===value.length?parsed.value:0;
  }
  function evalFre(stringArgument) {
    s.GARBA2();
    if(s.IS_MSX && Number.isInteger(ctx.msxStringCapacity)) {
      if(stringArgument)return Math.max(0,ctx.msxStringCapacity-(B.MEMSIZ-B.FRETOP));
      return Math.max(0,Math.min(B.FRETOP,B.MEMSIZ-ctx.msxStringCapacity)-B.STREND);
    }
    return u16(B.FRETOP-B.STREND);
  }
  function evalInstr(start,source,needle) {
    if(start>source.length||!source.length)return 0;if(!needle.length)return start;
    outer:for(let i=start-1;i+needle.length<=source.length;i++){for(let j=0;j<needle.length;j++)if(source[i+j]!==needle[j])continue outer;return i+1;}return 0;
  }
  function checkedFileChannel(value) {
    if(Number.isFinite(value)&&Math.trunc(value)===0){ctx.msxNextErrorNumber=59;err(28);}
    if(Number.isFinite(value)&&Math.trunc(value)>(ctx.msxMaxFiles??1)){ctx.msxNextErrorNumber=52;err(28);}
    if(!Number.isFinite(value)||value<1||value>255)fc();return Math.trunc(value);
  }
  function evalFileInput(count,value) {
    count=Math.trunc(count);if(!Number.isFinite(count)||count<1||count>255)fc();
    const channel=checkedFileChannel(value),bytes=new Uint8Array(count);
    for(let i=0;i<count;i++){if(s.io_channel_eof(channel)===true){ctx.msxNextErrorNumber=55;err(28);}const byte=s.io_read_channel_char(channel);if(byte<0){ctx.msxNextErrorNumber=s.io_channel_open(channel)?55:59;err(28);}bytes[i]=byte;}return bytes;
  }
  function evalEof(value) {
    const number=checkedFileChannel(value),end=s.io_channel_eof(number);
    if(end===null){ctx.msxNextErrorNumber=s.io_channel_open(number)&&(!s.io_channel_readable(number)||s.io_channel_random?.(number))?61:59;err(28);}return end?-1:0;
  }
  function evalFilePosition(kind,value) {
    const number=checkedFileChannel(value),result=kind==='LOC'?s.io_channel_loc(number):s.io_channel_lof(number);
    if(result===null){ctx.msxNextErrorNumber=59;err(28);}
    if(!Number.isSafeInteger(result)||result<0)throw new Error(kind==='LOC'?'LOC: режим или размер файла не поддерживается':'LOF: размер или режим файла не поддерживается');return result;
  }
  function evalInp(port){if(!Number.isFinite(port)||port<0||port>255)fc();return ctx.msxPorts.read(Math.trunc(port));}
  // Opt in only for numeric assignment expressions containing keyboard INPUT$.
  // Compilation is side-effect free; unsupported syntax fails before execution.
  function exprTryNumericKeyboardInput({allowListSeparators=false,stopAtThen=false,stopAtRightParen=false,stopAtOnTarget=false,stopAtForTo=false,stopAtForStep=false,stopAtOpenLen=false,resultKind='number',stopAtOpenMode=false,stopAtNameAs=false,stopAtCopyTo=false,parameterEnv=null,force=false,sourceStart=null}={}) {
    if(!s.IS_MSX)return null;
    if(sourceStart===null)cur();let p=sourceStart===null?B.TXTPTR:sourceStart,depth=0,quoted=false;const raw=[];
    for(let seen=0;seen<65536;seen++,p=u16(p+1)) {
      const c=MEM[p];const last=raw.findLast(ch=>ch!==32&&ch!==9);const stringBoundary=(resultKind==='string'||stopAtNameAs)&&isStringArgumentBoundary(p,{stopAtOpenMode,stopAtNameAs,stopAtCopyTo});const openLen=stopAtOpenLen&&c===TOKENS.LENK&&last!==undefined&&(last===41||last===34||(last>=48&&last<=57)||(last>=65&&last<=90)||last===36||last===37);if(c===0 || (!quoted && depth===0 && (stringBoundary||openLen||c===58||c===0xf0||(allowListSeparators&&(c===44||c===59))||(stopAtThen&&(c===166||c===137))||(stopAtRightParen&&c===41)||(stopAtOnTarget&&(c===137||c===141))||(stopAtForTo&&c===163)||(stopAtForStep&&c===168))))break;
      raw.push(c);if(c===34){quoted=!quoted;continue;}if(quoted)continue;
      if(c===40)depth++;else if(c===41)depth--;
    }
    const bytes=Uint8Array.from(raw);let keyboard=false,inQuote=false;
    for(let i=0;i<bytes.length;i++) {
      const c=bytes[i];if(c===34){inQuote=!inQuote;continue;}if(inQuote||c!==0xf6)continue;
      let j=i+1;while(bytes[j]===32||bytes[j]===9)j++;if(bytes[j]!==40)continue;
      let nesting=1,innerQuote=false,hasChannel=false;
      for(j++;j<bytes.length && nesting;j++) {
        const b=bytes[j];if(b===34){innerQuote=!innerQuote;continue;}if(innerQuote)continue;
        if(b===40)nesting++;else if(b===41)nesting--;else if(b===44&&nesting===1)hasChannel=true;
      }
      if(!nesting&&!hasChannel)keyboard=true;
    }
    if(!keyboard&&!force&&!containsKeyboardFn(bytes,new Set()))return null;
    const compileAtom=(source,offset)=>{
      const first=source[offset];if(first<65||first>90)return null;
      let next=offset+1,second=0;
      if(isNameChar(source[next])){second=source[next++];while(isNameChar(source[next]))next++;}
      if(source[next]===36)return null;
      const integer=source[next]===37;if(integer)next++;
      const numericName=()=>{
        if(ctx.msxDefaultString?.[first-65]&&!integer)err(E.TM);
        return integer||ctx.msxDefaultInteger?.[first-65]?first|128:first;
      };
      return {next,run:()=>{
        const name=numericName();
        // FN parameters are symbolic scalar bindings; an inner call shadows
        // its parent. Array accesses and unbound names use normal storage.
        const key=`${name},${second}`;
        for(let env=parameterEnv;env;env=env.parent){
          if(env.bindings instanceof Map && env.bindings.has(key))return env.bindings.get(key);
        }
        return readDouble(findVariable(name,second,true));
      },prepareArray:()=>{const name=numericName();return (...indices)=>readDouble(arrayAddress(name,second,indices,true));}};
    };
    const compileStringAtom=(source,offset)=>{
      const first=source[offset];if(first<65||first>90)return null;
      let next=offset+1,second=0;
      if(isNameChar(source[next]))second=source[next++];
      while(isNameChar(source[next]))next++;
      const explicitString=source[next]===36;
      if(explicitString)next++;
      else if([35,37,33].includes(source[next]))return null;
      return {next,isString:explicitString||!!ctx.msxDefaultString?.[first-65],run:()=>{
        if(!explicitString&&!ctx.msxDefaultString?.[first-65])err(E.TM);
        return stringFromDescriptor(findVariable(first,second|128,true));
      },prepareArray:()=>{
        if(!explicitString&&!ctx.msxDefaultString?.[first-65])err(E.TM);
        return (...indices)=>stringFromDescriptor(arrayAddress(first,second|128,indices,true));
      }};
    };
    let frames;
    const random=value=>{B.FAC=value;s.RND();return B.FAC;};
    const numericFunction=(token,value)=>{
      if(token===0xd6)return s.msxReadStick(value);
      if(token===0xe6)return s.msxReadTrigger(value);
      if(token===0xdf){const n=msxCint(value);if(n===null)err(E.OV);return n;}
      if(token===0xec||token===0xed)return s.msxReadVideo(token===0xec?'vpeek':'vdp',value);
      if(token===0xf2)return evalEof(value);
      B.FAC=value;s.FUNDSP[token-T.ONEFUN]();return B.FAC;
    };
    const systemValue=token=>token===0xd7?ctx.msxTextBuffer.cursor().y:token===0xd9?s.msxReadTime():token===0xfc?(ctx.msxErrorNumber??0):(ctx.msxErrorLine??0);
    const scalarConversion=(name,value)=>{
      if(name==='FIX')return Math.trunc(value);
      try {return name==='CSNG'?msxCvs(msxMks(value)):msxCvd(msxMkd(value));}
      catch(error){if(error instanceof RangeError)err(E.OV);throw error;}
    };
    const stringConversion=(name,value)=>{
      const length=name==='CVI'?2:name==='CVS'?4:8;if(value.length!==length)fc();
      if(name==='CVS')return msxCvs(value);if(name==='CVD')return msxCvd(value);
      const n=value[0]|value[1]<<8;return n>=32768?n-65536:n;
    };
    const compileStringPointer=(source,offset)=>{
      const atom=compileStringAtom(source,offset);if(!atom?.isString)return null;
      const first=source[offset],nextByte=source[offset+1],second=isNameChar(nextByte)?nextByte:0;
      return {next:atom.next,run:()=>{const address=findVariable(first,second|128,true);return (address<<16)>>16;},prepareArray:()=>(...indices)=>{const address=arrayAddress(first,second|128,indices,true);return (address<<16)>>16;}};
    };
    const diskFree=value=>{if(!Number.isFinite(value)||value<0||value>8)fc();return ctx.msxDiskInfo.freeClusters(Math.trunc(value));};
    const usrCall=(index)=>{if(!ctx.msxUsrAddresses?.has(index))fc();throw new Error(`USR${index}: выполнение машинного кода Z80 не поддерживается`);};
    const baseRead=value=>{if(!Number.isFinite(value)||value<0||value>19)fc();return (ctx.msxBaseTables??MSX1_BASE_DEFAULTS)[Math.trunc(value)];};
    const stringInkey=()=>{const key=s.io_read_key();return key<0?new Uint8Array(0):Uint8Array.of(key);};
    const fnPrepare=(first,second)=>{const def=s.def_get_definition(first,second);if(!def)err(34);return def;};
    const fnCall=(def,args)=>{
      if(args.length!==def.parameters.length)syntax();
      // Match deffn's allocation even if the body only observes free memory.
      for(const [n0,n1] of def.parameters)findVariable(n0,n1,true);
      let nested;const savedText=B.TXTPTR,savedLine=B.CURLIN;
      try { nested=exprTryNumericKeyboardInput({force:true,sourceStart:def.expression}); }
      finally { B.TXTPTR=savedText;B.CURLIN=savedLine;s.CHRGOT(); }
      let value,ready=false;
      return {poll(){
        if(ready)return true;
        const oldLine=B.CURLIN,oldText=B.TXTPTR,saved=[];
        try{
          for(let i=0;i<args.length;i++){
            const [n0,n1]=def.parameters[i],address=findVariable(n0,n1,true);
            saved.push({n0,n1,value:readDouble(address)});writeDouble(address,args[i]);
          }
          B.CURLIN=def.line;const step=nested.resume();if(!step.done)return false;value=step.value;ready=true;return true;
        }finally{
          for(let i=saved.length-1;i>=0;i--){const item=saved[i];writeDouble(findVariable(item.n0,item.n1,false),item.value);}
          B.CURLIN=oldLine;B.TXTPTR=oldText;s.CHRGOT();
        }
      },result(){if(!ready)throw new Error('FN is still waiting');return value;},cancel(){nested.cancel();}};
    };
    try { frames=compileMsxNumericFrames(bytes,{resultKind,readKey:s.io_read_input_key,compileAtom,compileStringAtom,compileStringPointer,validateIndex:arrayIndex,random,numericFunction,systemValue,stringVal:evalVal,stringInstr:evalInstr,stringInkey,stringNumeric:evalStringNumeric,stringRepeat:evalStringRepeat,stringPacked:evalStringPacked,stringRadix:evalStringRadix,stringDiskRead:evalDski,stringSprite:s.msxReadSpritePattern,stringAttr:fc,freeMemory:evalFre,scalarConversion,stringConversion,fileInput:evalFileInput,filePosition:evalFilePosition,portInput:evalInp,pointFunction:s.msxReadPoint,diskFree,printerPosition:s.io_printer_column,usrCall,baseRead,fnPrepare,fnCall,illegal:fc,divideByZero:()=>err(E.DV0),overflow:()=>err(E.OV),stringTooLong:()=>err(E.LS)}); }
    catch(error) { if(error instanceof SyntaxError||error instanceof RangeError)throw new Error(`INPUT$: неподдерживаемое выражение: ${error.message}`,{cause:error});throw error; }
    if(sourceStart===null){B.TXTPTR=p;s.CHRGOT();}return frames;
  }
  // One wrapper whose first argument is exactly INPUT$(n). No replay of n or
  // of later numeric arguments; unsupported nested/compound forms fall back.
  function isOpenModeBoundary(p) {
    if(MEM[p]===129)return true;
    if(MEM[p]!==65 || MEM[u16(p+1)]!==83)return false;
    const before=MEM[u16(p-1)],after=MEM[u16(p+2)];
    return (before===32||before===9||before===41||before===34) && (after===32||after===9||after===35||after===40||(after>=48&&after<=57));
  }
  function isStringArgumentBoundary(p,{stopAtOpenMode=false,stopAtNameAs=false,stopAtCopyTo=false}={}) {
    if(stopAtOpenMode&&isOpenModeBoundary(p))return true;
    if(stopAtCopyTo&&MEM[p]===163)return true;
    if(stopAtNameAs&&MEM[p]===65&&MEM[u16(p+1)]===83){
      const before=MEM[u16(p-1)],after=MEM[u16(p+2)];
      return ([9,32,34,36,37,41].includes(before)||(before>=48&&before<=57)) && (after===9||after===32||after===34||after===0xf6||(after>=65&&after<=90));
    }
    return false;
  }
  function exprTryKeyboardInputAssignment({allowListSeparators=false,stopAtOpenMode=false,stopAtNameAs=false,stopAtCopyTo=false}={}) {
    if(!s.IS_MSX) return null;
    const frames=exprTryNumericKeyboardInput({resultKind:'string',allowListSeparators,stopAtOpenMode,stopAtNameAs,stopAtCopyTo});
    if(frames){
      let result=null,ready=false;
      const input={poll(){if(ready)return true;const step=frames.resume();if(!step.done)return false;result=step.value;ready=true;return true;},result(){if(!ready)throw new Error('Expression is still waiting');return result;},cancel(){frames.cancel();}};
      return {input,frames:true};
    }
    return null;
  }
  function exprFinishKeyboardInputAssignment(pending) {
    return pending.input.result();
  }
  function parsePrimary() {
    let c=cur();
    if(s.IS_MSX && c===0xdf) {take();if(cur()!==40)syntax();s.CHRGET();const value=parseOr();expectClose();const n=msxCint(value);if(n===null)err(E.OV);return n;}
    if(s.IS_MSX && c===0xd7) {take();return ctx.msxTextBuffer.cursor().y;}
    if(s.IS_MSX && c===0xd9) {take();return s.msxReadTime();}
    if(s.IS_MSX && c===0xd6) {take();if(cur()!==40)syntax();s.CHRGET();const index=parseOr();expectClose();return s.msxReadStick(index);}
    if(s.IS_MSX && c===0xd4) {
      take(); let relative=false;if(cur()===168){relative=true;s.CHRGET();}
      if(cur()!==40) syntax();s.CHRGET();const x=parseOr();if(cur()!==44) syntax();s.CHRGET();const y=parseOr();expectClose();
      return s.msxReadPoint(x,y,relative);
    }
    if(s.IS_MSX && (c===0xfc || c===0xfd)) { take(); return c===0xfc ? (ctx.msxErrorNumber??0) : (ctx.msxErrorLine??0); }
    if(c===40) { s.CHRGET(); const v=parseOr(); if(cur()!==41) syntax(); s.CHRGET(); return v; }
    if (s.IS_MSX && c===38) {
      s.CHRGET(); const base = cur()===72 ? 16 : cur()===66 ? 2 : 0;
      if (!base) syntax(); s.CHRGET(); let digits='';
      while (base===16 ? /[0-9A-F]/.test(String.fromCharCode(cur())) : cur()===48 || cur()===49) {
        digits+=String.fromCharCode(cur()); s.CHRGET(); if(digits.length>16) fc();
      }
      if (!digits) syntax(); const value=parseInt(digits,base); if(value>65535) fc(); return value>32767?value-65536:value;
    }
    if((c>=48&&c<=57)||c===46) {
      let text='',seenE=false;
      while(text.length+1<96) {
        c=cur(); if((c>=48&&c<=57)||c===46) { text+=String.fromCharCode(c); s.CHRGET(); continue; }
        if(!seenE&&(c===69||c===101)) { seenE=true; text+='E'; s.CHRGET(); c=cur(); if(c===43||c===45||(s.IS_MSX&&(c===T.PLUS||c===T.MINUS))) { text+=(c===T.PLUS?'+':c===T.MINUS?'-':String.fromCharCode(c)); s.CHRGET(); } continue; }
        break;
      }
      if(!text.length) syntax(); const parsed=strtod(text); if(parsed.end===0||parsed.end!==text.length) syntax(); if(!Number.isFinite(parsed.value)) err(E.OV); return parsed.value;
    }
    if(s.IS_MSX && c===0xe6) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const value=parseOr(); expectClose(); return s.msxReadTrigger(value);
    }
    if(s.IS_MSX && c===0xf2) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const channel=parseOr(); expectClose();
      return evalEof(channel);
    }
    if(s.IS_MSX && c===0xf4) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); let start=1;
      if(!exprNextIsString()) { const n=Math.trunc(parseOr()); if(!Number.isFinite(n)||n<1||n>255) fc(); start=n; if(cur()!==44) syntax(); s.CHRGET(); }
      const source=parseStringExpression(); if(cur()!==44) syntax(); s.CHRGET(); const needle=parseStringExpression(); expectClose();
      return evalInstr(start,source,needle);
    }
    if(s.IS_MSX && (c===0xec || c===0xed)) {
      const token=take(); if(cur()!==40) syntax(); s.CHRGET(); const value=parseOr(); expectClose();
      return s.msxReadVideo(token===0xec?'vpeek':'vdp',value);
    }
    // CRUNCH retains L and tokenizes POS in LPOS, so recognize this exact call.
    const isLpos=s.IS_MSX && c===76 && MEM[u16(B.TXTPTR+1)]===T.FRE+1;
    let lposParen=u16(B.TXTPTR+2);if(isLpos)while(MEM[lposParen]===32||MEM[lposParen]===9)lposParen=u16(lposParen+1);
    if(isLpos && MEM[lposParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();
      if(exprNextIsString()&&!exprStringHasRelation())parseStringExpression();else parseOr();
      expectClose();return s.io_printer_column();
    }
    // FIX is recognized only as a function call, leaving ordinary names intact.
    const isFix=s.IS_MSX && c===70 && MEM[u16(B.TXTPTR+1)]===73 && MEM[u16(B.TXTPTR+2)]===88;
    let fixParen=u16(B.TXTPTR+3);if(isFix)while(MEM[fixParen]===32||MEM[fixParen]===9)fixParen=u16(fixParen+1);
    if(isFix && MEM[fixParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const value=parseOr();expectClose();return Math.trunc(value);
    }
    // DSKF obtains real free-cluster information from an attached disk model.
    const isDskf=s.IS_MSX && c===68 && MEM[u16(B.TXTPTR+1)]===83 && MEM[u16(B.TXTPTR+2)]===75 && MEM[u16(B.TXTPTR+3)]===70;
    let dskfParen=u16(B.TXTPTR+4);if(isDskf)while(MEM[dskfParen]===32||MEM[dskfParen]===9)dskfParen=u16(dskfParen+1);
    if(isDskf && MEM[dskfParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();const drive=parseOr();expectClose();
      if(!Number.isFinite(drive)||drive<0||drive>8)fc();return ctx.msxDiskInfo.freeClusters(Math.trunc(drive));
    }
    // The string descriptor is length + little-endian data address, as on
    // MSX. Numeric storage and file control blocks use incompatible layouts.
    const isVarptr=s.IS_MSX && c===86 && [65,82,80,84,82].every((v,i)=>MEM[u16(B.TXTPTR+1+i)]===v);
    let varptrParen=u16(B.TXTPTR+6);if(isVarptr)while(MEM[varptrParen]===32||MEM[varptrParen]===9)varptrParen=u16(varptrParen+1);
    if(isVarptr && MEM[varptrParen]===40) {
      for(let i=0;i<7;i++)s.CHRGET();
      if(cur()===35)throw new Error('VARPTR: адреса файловых каналов пока не поддерживаются');
      const {address,type}=exprParseAnyLvalue();expectClose();
      if(type!==2)throw new Error('VARPTR: формат числовых переменных MSX пока не поддерживается');
      return (address<<16)>>16;
    }
    // BASE currently exposes only the documented default MSX1 table addresses.
    if(isMsxBase(ctx,s)) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const value=parseOr();expectClose();
      if(!Number.isFinite(value)||value<0||value>19)fc();return (ctx.msxBaseTables??MSX1_BASE_DEFAULTS)[Math.trunc(value)];
    }
    // INP delegates to a real host-supplied port model; no device is invented.
    const isInp=s.IS_MSX && c===73 && MEM[u16(B.TXTPTR+1)]===78 && MEM[u16(B.TXTPTR+2)]===80;
    let inpParen=u16(B.TXTPTR+3);if(isInp)while(MEM[inpParen]===32||MEM[inpParen]===9)inpParen=u16(inpParen+1);
    if(isInp && MEM[inpParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();const port=parseOr();expectClose();
      return evalInp(port);
    }
    // CDBL converts to the current approximation of fourteen BCD digits. The
    // Number-based engine does not preserve a decimal double type afterwards.
    const isCdbl=s.IS_MSX && c===67 && MEM[u16(B.TXTPTR+1)]===68 && MEM[u16(B.TXTPTR+2)]===66 && MEM[u16(B.TXTPTR+3)]===76;
    let cdblParen=u16(B.TXTPTR+4);if(isCdbl)while(MEM[cdblParen]===32||MEM[cdblParen]===9)cdblParen=u16(cdblParen+1);
    if(isCdbl && MEM[cdblParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const value=parseOr();expectClose();
      try { return msxCvd(msxMkd(value)); } catch(error) { if(error instanceof RangeError) err(E.OV); throw error; }
    }
    // CSNG converts the value to six decimal digits. The current Number-based
    // engine does not preserve the resulting single type in later arithmetic.
    const isCsng=s.IS_MSX && c===67 && MEM[u16(B.TXTPTR+1)]===83 && MEM[u16(B.TXTPTR+2)]===78 && MEM[u16(B.TXTPTR+3)]===71;
    let csngParen=u16(B.TXTPTR+4);if(isCsng)while(MEM[csngParen]===32||MEM[csngParen]===9)csngParen=u16(csngParen+1);
    if(isCsng && MEM[csngParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const value=parseOr();expectClose();
      try { return msxCvs(msxMks(value)); } catch(error) { if(error instanceof RangeError) err(E.OV); throw error; }
    }
    // CVD is recognized in expression position without consuming a token byte.
    const isCvd=s.IS_MSX && c===67 && MEM[u16(B.TXTPTR+1)]===86 && MEM[u16(B.TXTPTR+2)]===68;
    let cvdParen=u16(B.TXTPTR+3);if(isCvd)while(MEM[cvdParen]===32||MEM[cvdParen]===9)cvdParen=u16(cvdParen+1);
    if(isCvd && MEM[cvdParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const bytes=parseStringExpression();expectClose();
      if(bytes.length!==8)fc();return msxCvd(bytes);
    }
    // CVS is recognized in expression position without consuming a token byte.
    const isCvs=s.IS_MSX && c===67 && MEM[u16(B.TXTPTR+1)]===86 && MEM[u16(B.TXTPTR+2)]===83;
    let cvsParen=u16(B.TXTPTR+3);if(isCvs)while(MEM[cvsParen]===32||MEM[cvsParen]===9)cvsParen=u16(cvsParen+1);
    if(isCvs && MEM[cvsParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const bytes=parseStringExpression();expectClose();
      if(bytes.length!==4)fc();return msxCvs(bytes);
    }
    // CVI is recognized in expression position without consuming a token byte.
    const isCvi=s.IS_MSX && c===67 && MEM[u16(B.TXTPTR+1)]===86 && MEM[u16(B.TXTPTR+2)]===73;
    let cviParen=u16(B.TXTPTR+3);if(isCvi)while(MEM[cviParen]===32||MEM[cviParen]===9)cviParen=u16(cviParen+1);
    if(isCvi && MEM[cviParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();
      const bytes=parseStringExpression();expectClose();
      if(bytes.length!==2)fc();const value=bytes[0]|(bytes[1]<<8);return value>=32768?value-65536:value;
    }
    // LOF remains as literal characters in this port's token stream. Match
    // only the exact function spelling; identifiers, strings and REM remain untouched.
    const isLoc=s.IS_MSX && c===76 && MEM[u16(B.TXTPTR+1)]===79 && MEM[u16(B.TXTPTR+2)]===67;
    let locParen=u16(B.TXTPTR+3);if(isLoc)while(MEM[locParen]===32||MEM[locParen]===9)locParen=u16(locParen+1);
    if(isLoc && MEM[locParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();const value=parseOr();expectClose();
      return evalFilePosition('LOC',value);
    }
    const isLof=s.IS_MSX && c===76 && MEM[u16(B.TXTPTR+1)]===79 && MEM[u16(B.TXTPTR+2)]===70;
    let lofParen=u16(B.TXTPTR+3);if(isLof)while(MEM[lofParen]===32||MEM[lofParen]===9)lofParen=u16(lofParen+1);
    if(isLof && MEM[lofParen]===40) {
      s.CHRGET();s.CHRGET();s.CHRGET();s.CHRGET();const value=parseOr();expectClose();
      return evalFilePosition('LOF',value);
    }
    if(c>=65&&c<=90) return loadVariable();
    if(c===T.FN) return s.def_eval_call();
    if(c===T.LEN||c===T.VAL||c===T.ASC) {
      const tk=take(); if(cur()!==40) syntax(); s.CHRGET(); const text=parseStringExpression(); expectClose();
      if(tk===T.LEN) return text.length; if(tk===T.ASC) { if(!text.length) fc(); return text[0]; }
      return evalVal(text);
    }
    if(c===T.FRE) {
      take(); if(cur()!==40) syntax(); s.CHRGET(); const stringArgument=exprNextIsString(); if(stringArgument)parseStringExpression(); else parseOr(); expectClose(); return evalFre(stringArgument);
    }
    if(s.IS_MSX && c===T.FRE+1) {
      take(); if(cur()!==40) syntax(); s.CHRGET();
      if(exprNextIsString() && !exprStringHasRelation()) parseStringExpression(); else parseOr();
      expectClose(); return B.TRMPOS;
    }
    if(s.IS_MSX && c===T.ONEFUN+3) {
      take(); let index=0;
      if(cur()>=48 && cur()<=57) {index=cur()-48;s.CHRGET();}
      if(cur()!==40) syntax();s.CHRGET();parseOr();expectClose();
      if(!ctx.msxUsrAddresses?.has(index)) fc();
      throw new Error(`USR${index}: выполнение машинного кода Z80 не поддерживается`);
    }
    if(c>=T.ONEFUN&&c<=T.MID) {
      const tk=take(); if(cur()!==40) syntax(); s.CHRGET(); B.FAC=parseOr(); if(cur()!==41) syntax(); s.CHRGET();
      s.FUNDSP[tk-T.ONEFUN](); return B.FAC;
    }
    syntax();
  }
  function parseUnary() { const c=cur(); if(c===T.MINUS||c===45) { s.CHRGET(); return -parseUnary(); } if(c===T.PLUS||c===43) { s.CHRGET(); return parseUnary(); } return parsePower(); }
  function parseSignedPrimary() {
    const c=cur(); if(c===T.MINUS||c===45) { s.CHRGET(); return -parseSignedPrimary(); }
    if(c===T.PLUS||c===43) { s.CHRGET(); return parseSignedPrimary(); } return parsePrimary();
  }
  function parsePower() {
    let lhs=parsePrimary();
    while(cur()===T.POW) { s.CHRGET(); if(s.IS_MSX&&exprNextIsString()){parseStringTerm();err(E.TM);} lhs=Math.pow(lhs,s.IS_MSX?parseSignedPrimary():parseUnary()); if(Number.isNaN(lhs)) fc(); if(!Number.isFinite(lhs)) err(E.OV); }
    return lhs;
  }
  function parseProduct() {
    let lhs=parseUnary(); for (;;) { const op=cur(); if(op!==T.MUL&&op!==T.DIV) return lhs; s.CHRGET(); if(s.IS_MSX&&exprNextIsString()){parseStringTerm();err(E.TM);} const rhs=parseUnary();
      if(op===T.MUL) lhs*=rhs; else { if(rhs===0) err(E.DV0); lhs/=rhs; }
      // MSX double-precision BCD cannot represent magnitude 1E63 or above.
      // This bounds overflow; decimal rounding and underflow remain separate.
      if(!Number.isFinite(lhs) || (s.IS_MSX && Math.abs(lhs)>=1e63)) err(E.OV); }
  }
  // MSX BASIC gives integer division lower priority than * and /, but higher
  // than + and -. Its operands and quotient are truncated towards zero.
  // The byte remains ASCII in the experimental token stream (no free token).
  function parseIntegerDivide() {
    let lhs=parseProduct();
    while(s.IS_MSX && cur()===92) {
      s.CHRGET(); if(exprNextIsString()){parseStringTerm();err(E.TM);} const rhs=parseProduct();
      const a=Math.trunc(lhs), b=Math.trunc(rhs);
      if (!Number.isFinite(a) || !Number.isFinite(b) || a < -32768 || a > 32767 || b < -32768 || b > 32767) err(E.OV);
      if (b===0) err(E.DV0);
      lhs=Math.trunc(a/b);
    }
    return lhs;
  }
  // MOD follows integer division in precedence and operates on signed integers.
  function parseMod() {
    let lhs=parseIntegerDivide();
    while(s.IS_MSX && cur()===0xd0) {
      s.CHRGET(); if(exprNextIsString()){parseStringTerm();err(E.TM);} const rhs=parseIntegerDivide();
      const a=Math.trunc(lhs), b=Math.trunc(rhs);
      if (!Number.isFinite(a) || !Number.isFinite(b) || a < -32768 || a > 32767 || b < -32768 || b > 32767) err(E.OV);
      if (b===0) err(E.DV0);
      lhs=a % b;
    }
    return lhs;
  }
  function parseSum() {
    let lhs=parseMod(); for (;;) { const op=cur(); if(op!==T.PLUS&&op!==T.MINUS) return lhs; s.CHRGET(); if(s.IS_MSX&&exprNextIsString()){parseStringTerm();err(E.TM);} const rhs=parseMod(); lhs=op===T.PLUS ? lhs+rhs : lhs-rhs; if(!Number.isFinite(lhs)) err(E.OV); }
  }
  function parseNot() { if(cur()===T.NOT) { s.CHRGET(); return (~bitwiseValue(parseNot()) << 16) >> 16; } return parseRelation(); }
  function bitwiseValue(v) { return integerValue(s.IS_MSX ? Math.trunc(v) : v); }
  function parseAnd() { let lhs=parseNot(); while(cur()===T.AND) { s.CHRGET(); lhs=((bitwiseValue(lhs)&bitwiseValue(parseNot())) << 16) >> 16; } return lhs; }
  function parseOrBits() { let lhs=parseAnd(); while(cur()===T.OR) { s.CHRGET(); lhs=((bitwiseValue(lhs)|bitwiseValue(parseAnd())) << 16) >> 16; } return lhs; }
  function parseXor() { let lhs=parseOrBits(); while(s.IS_MSX && cur()===0xd8) { s.CHRGET(); lhs=((bitwiseValue(lhs)^bitwiseValue(parseOrBits())) << 16) >> 16; } return lhs; }
  function parseEqv() { let lhs=parseXor(); while(s.IS_MSX && cur()===0xda) { s.CHRGET(); lhs=((~(bitwiseValue(lhs)^bitwiseValue(parseXor()))) << 16) >> 16; } return lhs; }
  function parseOr() { let lhs=parseEqv(); while(s.IS_MSX && cur()===0xdb) { s.CHRGET(); lhs=(((~bitwiseValue(lhs))|bitwiseValue(parseEqv())) << 16) >> 16; } return lhs; }
  function mask() { let bits=0; while([T.GT,T.EQ,T.LT].includes(cur())) { const op=take(); bits|=op===T.GT?1:op===T.EQ?2:4; } return bits; }
  function relationResult(cmp,bits) { return ((cmp>0&&(bits&1))||(cmp===0&&(bits&2))||(cmp<0&&(bits&4))) ? -1 : 0; }
  function parseRelation() {
    if(exprNextIsString()) {
      const lhs=parseStringExpression(); if(![T.GT,T.EQ,T.LT].includes(cur())) err(E.TM); const bits=mask(); if(!exprNextIsString()){if(s.IS_MSX)parseSum();err(E.TM);}
      const rhs=parseStringExpression(); let cmp=0; for(let i=0;i<Math.min(lhs.length,rhs.length);i++) if((cmp=lhs[i]-rhs[i])!==0) break;
      return relationResult(cmp||lhs.length-rhs.length,bits);
    }
    const lhs=parseSum(); if(![T.GT,T.EQ,T.LT].includes(cur())) return lhs; const bits=mask(); if(s.IS_MSX&&exprNextIsString()){parseStringTerm();err(E.TM);} const rhs=parseSum();
    return relationResult(lhs>rhs?1:lhs<rhs?-1:lhs===rhs?0:NaN,bits);
  }
  function FRMEVL_C() { B.VALTYP=0; B.FAC=parseOr(); return B.FAC; }
  return {
    FRMEVL_C, expr_require_end:exprRequireEnd, expr_next_is_string:exprNextIsString, expr_string_has_relation:exprStringHasRelation,
    expr_parse_any_lvalue:exprParseAnyLvalue, expr_parse_symbolic_lvalue:exprParseSymbolicLvalue, expr_parse_lvalue:parseVariable, expr_try_keyboard_lvalue:exprTryKeyboardLvalue, expr_store_variable:exprStoreVariable,
    expr_variable_by_name:findVariable, expr_dim_arrays:exprDimArrays, expr_string_value:exprStringValue, expr_store_string:exprStoreString, expr_try_keyboard_input_assignment:exprTryKeyboardInputAssignment, expr_finish_keyboard_input_assignment:exprFinishKeyboardInputAssignment, expr_try_numeric_keyboard_input:exprTryNumericKeyboardInput,
    print_number(v) { if(v===0) v=0; if(v>=0) s.OUTSPC(); s.outs(s.IS_MSX?formatMsxNumber(v):formatGeneral(v)); s.OUTSPC(); },
    FADDT() { B.FAC=B.ARG+B.FAC; }, FSUBT() { B.FAC=B.ARG-B.FAC; }, FMULTT() { B.FAC=B.ARG*B.FAC; },
    FDIVT() { if(B.FAC===0) err(E.DV0); B.FAC=B.ARG/B.FAC; }, FPWRT() { B.FAC=Math.pow(B.ARG,B.FAC); },
    ANDOP() { B.FAC=((integerValue(B.ARG)&integerValue(B.FAC)) << 16) >> 16; },
    OROP() { B.FAC=((integerValue(B.ARG)|integerValue(B.FAC)) << 16) >> 16; },
    NEGOP() { B.FAC=-B.FAC; }, NOTOP() { B.FAC=(~integerValue(B.FAC) << 16) >> 16; }, DOREL() {},
  };
}
