import {createMsxExpressionFrames} from './msx-expression-frames.mjs';
import {createMsxKeyboardInput} from './msx-keyboard-input.mjs';
import {strtod} from './c-number.mjs';

// Compile an isolated slice of the interpreter's token stream into explicit
// frames. This supports a bounded numeric and bitwise grammar, keyboard INPUT$
// in supported string functions, and RND. Other tokens are rejected, not guessed.
// compileAtom, if supplied, must inspect bytes only and return a deferred
// {next, run} for an atom; it must not execute or consume any side effect.
// Ordinary expressions without keyboard INPUT$ continue through the normal parser.
export function compileMsxNumericFrames(bytes,{resultKind='number',readKey,compileAtom,compileStringAtom,compileStringPointer,validateIndex,random,numericFunction,systemValue,stringVal,stringInstr,stringInkey,stringNumeric,stringRepeat,stringPacked,stringRadix,stringDiskRead,stringSprite,stringAttr,freeMemory,scalarConversion,stringConversion,fileInput,filePosition,portInput,pointFunction,diskFree,printerPosition,usrCall,baseRead,fnPrepare,fnCall,illegal,divideByZero,overflow,stringTooLong}={}) {
  if(!(bytes instanceof Uint8Array))throw new TypeError('Expected token bytes');
  if(resultKind!=='number'&&resultKind!=='string')throw new TypeError('Invalid expression result kind');
  if(typeof readKey!=='function')throw new TypeError('Expected keyboard reader');
  const code=[];let pos=0;
  const T={NOT:167,PLUS:169,MINUS:170,MUL:171,DIV:172,POW:173,AND:174,OR:175,GT:176,EQ:177,LT:178,RND:186,LEN:194,ASC:197,LEFT:199,RIGHT:200,MID:201,MOD:0xd0,XOR:0xd8,EQV:0xda,IMP:0xdb,INPUT:0xf6};
  const skip=()=>{while(bytes[pos]===32||bytes[pos]===9)pos++;};
  const peek=()=>{skip();return bytes[pos];};
  const consume=code=>{if(peek()!==code)throw new SyntaxError('Unsupported numeric expression');pos++;};
  const fail=(fn,message)=>{if(typeof fn==='function')fn();throw new RangeError(message);};
  const finite=value=>{if(!Number.isFinite(value))fail(overflow,'Numeric overflow');return value;};
  const integer=value=>{const n=Math.trunc(value);if(!Number.isFinite(n)||n < -32768 || n > 32767)fail(overflow,'Integer overflow');return n;};
  const unaryFunctions=new Set([179,180,181,184,185,187,188,189,190,191,192,193,0xd6,0xdf,0xe6,0xec,0xed,0xf2]);
  const systemValues=new Set([0xd7,0xd9,0xfc,0xfd]);
  function isStringStart() {
    const c=peek();if([34,T.INPUT,T.LEFT,T.RIGHT,T.MID,195,198,0xf1,0xf5,0xd2,0xdc,0xdd,0xde,0xff].includes(c))return true;
    if(['MKI$','MKS$','MKD$','DSKI$','ATTR$'].some(rawCall))return true;
    return typeof compileStringAtom==='function' && !!compileStringAtom(bytes,pos)?.isString;
  }
  // Mirrors exprStringHasRelation without evaluating a string operand.
  function hasStringRelation() {
    let depth=0,quoted=false;
    for(let i=pos;i<bytes.length;i++){
      const c=bytes[i];if(c===34){quoted=!quoted;continue;}if(quoted)continue;
      if(c===40){depth++;continue;}if(c===41){if(depth===0)return false;depth--;continue;}
      if(depth===0){if([T.GT,T.EQ,T.LT,T.MINUS,T.MUL,T.DIV,T.POW,T.AND,T.OR,92,T.MOD,T.XOR,T.EQV,T.IMP].includes(c))return true;if(c===44||c===59||c===58)return false;}
    }
    return false;
  }
  function rawCall(name) {
    for(let i=0;i<name.length;i++)if(bytes[pos+i]!==name.charCodeAt(i))return false;
    let p=pos+name.length;while(bytes[p]===32||bytes[p]===9)p++;
    return bytes[p]===40;
  }
  function stringTerm() {
    const c=peek();
    if(rawCall('ATTR$')) {
      if(typeof stringAttr!=='function')throw new SyntaxError('ATTR$ callback unavailable');
      pos+=5;consume(40);let depth=1,quoted=false;
      while(pos<bytes.length&&depth){const b=bytes[pos++];if(b===34)quoted=!quoted;else if(!quoted&&b===40)depth++;else if(!quoted&&b===41)depth--;}
      if(depth||quoted)throw new SyntaxError('Unterminated ATTR$ call');
      code.push({kind:'evaluate',run:stringAttr});return;
    }
    if(rawCall('DSKI$')) {
      if(typeof stringDiskRead!=='function')throw new SyntaxError('DSKI$ callback unavailable');
      pos+=5;consume(40);imp();consume(44);imp();consume(41);
      code.push({kind:'apply',arity:2,run:stringDiskRead});return;
    }
    for(const name of ['MKI$','MKS$','MKD$'])if(rawCall(name)) {
      if(typeof stringPacked!=='function')throw new SyntaxError('Numeric packing callback unavailable');
      pos+=name.length;consume(40);imp();consume(41);
      code.push({kind:'apply',arity:1,run:value=>stringPacked(name,value)});return;
    }
    if(c===0xdc||c===0xdd||c===0xde) {
      if(typeof stringRadix!=='function')throw new SyntaxError('String radix callback unavailable');
      const token=c;pos++;consume(40);imp();consume(41);
      code.push({kind:'apply',arity:1,run:value=>stringRadix(token,value)});return;
    }
    if(c===0xff) {
      if(typeof stringSprite!=='function')throw new SyntaxError('SPRITE$ callback unavailable');
      pos++;consume(40);imp();consume(41);code.push({kind:'apply',arity:1,run:stringSprite});return;
    }
    if(c===0xf1) {
      if(typeof stringInkey!=='function')throw new SyntaxError('INKEY$ callback unavailable');
      pos++;code.push({kind:'evaluate',run:stringInkey});return;
    }
    if(c===195||c===198||c===0xd2) {
      if(typeof stringNumeric!=='function')throw new SyntaxError('String function callback unavailable');
      const token=c;pos++;consume(40);imp();consume(41);
      code.push({kind:'apply',arity:1,run:value=>stringNumeric(token,value)});return;
    }
    if(c===0xf5) {
      if(typeof stringRepeat!=='function')throw new SyntaxError('STRING$ callback unavailable');
      pos++;consume(40);imp();
      code.push({kind:'apply',arity:1,run:value=>{const n=Math.trunc(value);if(!Number.isFinite(n)||n<0||n>255)fail(illegal,'Invalid STRING$ length');return n;}});
      consume(44);if(isStringStart())stringExpression();else imp();consume(41);
      code.push({kind:'apply',arity:2,run:stringRepeat});return;
    }
    if(c===T.INPUT){
      pos++;consume(40);imp();
      code.push({kind:'apply',arity:1,run:value=>{const count=Math.trunc(value);if(!Number.isFinite(count)||count<1||count>255)fail(illegal,'Invalid INPUT$ length');return count;}});
      if(peek()===44) {
        if(typeof fileInput!=='function')throw new SyntaxError('File INPUT$ callback unavailable');
        pos++;if(peek()===35)pos++;imp();consume(41);
        code.push({kind:'apply',arity:2,run:fileInput});return;
      }
      consume(41);
      code.push({kind:'await',arity:1,create:value=>{
        const count=Math.trunc(value);if(!Number.isFinite(count)||count<1||count>255)fail(illegal,'Invalid INPUT$ length');
        return createMsxKeyboardInput(count,readKey);
      }});return;
    }
    if(c===34){
      const start=++pos;while(pos<bytes.length&&bytes[pos]!==34)pos++;
      // The ordinary MSX string parser accepts a literal up to end-of-line.
      const value=bytes.slice(start,pos);if(bytes[pos]===34)pos++;
      code.push({kind:'evaluate',run:()=>{if(value.length>255)fail(stringTooLong,'String too long');return value;}});return;
    }
    if(c===T.LEFT||c===T.RIGHT||c===T.MID){
      const fn=c;pos++;consume(40);stringExpression();consume(44);imp();
      code.push({kind:'apply',arity:1,run:value=>{
        const n=Math.trunc(value);if(!Number.isFinite(n)||n<0||n>255||(fn===T.MID&&n===0))fail(illegal,'Invalid string index');return n;
      }});
      let explicitLength=false;
      if(fn===T.MID&&peek()===44){
        pos++;imp();explicitLength=true;
        code.push({kind:'apply',arity:1,run:value=>{const n=Math.trunc(value);if(!Number.isFinite(n)||n<0||n>255)fail(illegal,'Invalid string length');return n;}});
      }
      consume(41);
      code.push({kind:'apply',arity:explicitLength?3:2,run:(text,first,length=255)=>{
        if(!(text instanceof Uint8Array))throw new TypeError('Expected BASIC string bytes');
        if(fn===T.LEFT)return text.slice(0,first);
        if(fn===T.RIGHT)return text.slice(Math.max(0,text.length-first));
        return text.slice(first-1,first-1+length);
      }});return;
    }
    if(typeof compileStringAtom==='function'){
      const atom=compileStringAtom(bytes,pos);
      if(atom && Number.isInteger(atom.next) && atom.next>pos && atom.next<=bytes.length && typeof atom.run==='function'){
        pos=atom.next;
        if(peek()===40) {
          if(typeof atom.prepareArray!=='function'||typeof validateIndex!=='function')throw new SyntaxError('String array callback unavailable');
          code.push({kind:'evaluate',run:atom.prepareArray});pos++;let count=0;
          do {if(++count>255)throw new RangeError('Too many array dimensions');imp();code.push({kind:'apply',arity:1,run:validateIndex});if(peek()!==44)break;pos++;} while(true);
          consume(41);code.push({kind:'apply',arity:count+1,run:(read,...indices)=>read(...indices)});return;
        }
        code.push({kind:'evaluate',run:atom.run});return;
      }
    }
    throw new SyntaxError('Unsupported string expression atom');
  }
  function stringExpression(){
    stringTerm();
    while(peek()===T.PLUS||peek()===43){pos++;stringTerm();code.push({kind:'apply',arity:2,run:(a,b)=>{
      if(!(a instanceof Uint8Array)||!(b instanceof Uint8Array))throw new TypeError('Expected BASIC string bytes');
      if(a.length+b.length>255)fail(stringTooLong,'String too long');
      const result=new Uint8Array(a.length+b.length);result.set(a);result.set(b,a.length);return result;
    }});}
  }
  function primary() {
    let c=peek();
    if(c===40){pos++;imp();consume(41);return;}
    if(c===164){
      if(typeof fnPrepare!=='function'||typeof fnCall!=='function')throw new SyntaxError('FN callback unavailable');
      pos++;skip();const first=bytes[pos++];if(first<65||first>90)throw new SyntaxError('Invalid FN name');
      let second=0;if((bytes[pos]>=65&&bytes[pos]<=90)||(bytes[pos]>=48&&bytes[pos]<=57)){second=bytes[pos++];while((bytes[pos]>=65&&bytes[pos]<=90)||(bytes[pos]>=48&&bytes[pos]<=57))pos++;}
      code.push({kind:'evaluate',run:()=>fnPrepare(first,second)});
      consume(40);let count=0;do {imp();count++;if(peek()!==44)break;pos++;}while(true);consume(41);
      code.push({kind:'await',arity:count+1,create:(def,...args)=>fnCall(def,args)});return;
    }
    if(rawCall('BASE')) {
      if(typeof baseRead!=='function')throw new SyntaxError('BASE callback unavailable');
      pos+=4;consume(40);imp();consume(41);
      code.push({kind:'apply',arity:1,run:baseRead});return;
    }
    if((c===70 && bytes[pos+1]===184)||rawCall('FPOS'))throw new Error('FPOS: устройство пока не поддерживается');
    if(c===182) {
      if(typeof usrCall!=='function')throw new SyntaxError('USR callback unavailable');
      pos++;let index=0;if(peek()>=48&&peek()<=57){index=bytes[pos]-48;pos++;}
      consume(40);imp();consume(41);code.push({kind:'apply',arity:1,run:value=>usrCall(index,value)});return;
    }
    if(rawCall('VARPTR')) {
      if(typeof compileStringPointer!=='function')throw new SyntaxError('VARPTR callback unavailable');
      pos+=6;consume(40);skip();const variable=compileStringPointer(bytes,pos);
      if(!variable || !Number.isInteger(variable.next) || variable.next<=pos || typeof variable.run!=='function')throw new SyntaxError('Unsupported VARPTR target');
      pos=variable.next;
      if(peek()===40){
        if(typeof variable.prepareArray!=='function'||typeof validateIndex!=='function')throw new SyntaxError('VARPTR array callback unavailable');
        code.push({kind:'evaluate',run:variable.prepareArray});pos++;let count=0;
        do{if(++count>255)throw new RangeError('Too many array dimensions');imp();code.push({kind:'apply',arity:1,run:validateIndex});if(peek()!==44)break;pos++;}while(true);
        consume(41);code.push({kind:'apply',arity:count+1,run:(read,...indices)=>read(...indices)});
      }else code.push({kind:'evaluate',run:variable.run});
      consume(41);return;
    }
    if(c===76 && bytes[pos+1]===184) {
      let p=pos+2;while(bytes[p]===32||bytes[p]===9)p++;
      if(bytes[p]===40) {
        if(typeof printerPosition!=='function')throw new SyntaxError('LPOS callback unavailable');
        pos=p+1;if(isStringStart()&&!hasStringRelation())stringExpression();else imp();consume(41);
        code.push({kind:'apply',arity:1,run:()=>printerPosition()});return;
      }
    }
    for(const name of ['CVI','CVS','CVD'])if(rawCall(name)) {
      if(typeof stringConversion!=='function')throw new SyntaxError('String conversion callback unavailable');
      pos+=name.length;consume(40);stringExpression();consume(41);
      code.push({kind:'apply',arity:1,run:text=>stringConversion(name,text)});return;
    }
    if(c===0xd4) {
      if(typeof pointFunction!=='function')throw new SyntaxError('POINT callback unavailable');
      pos++;let relative=false;if(peek()===168){relative=true;pos++;}consume(40);imp();consume(44);imp();consume(41);
      code.push({kind:'apply',arity:2,run:(x,y)=>pointFunction(x,y,relative)});return;
    }
    if(c===183) {
      if(typeof freeMemory!=='function')throw new SyntaxError('FRE callback unavailable');
      pos++;consume(40);const asString=isStringStart();if(asString)stringExpression();else imp();consume(41);
      code.push({kind:'apply',arity:1,run:()=>freeMemory(asString)});return;
    }
    if(c===0xf4) {
      if(typeof stringInstr!=='function')throw new SyntaxError('INSTR callback unavailable');
      pos++;consume(40);
      if(isStringStart())code.push({kind:'value',value:1});
      else {imp();code.push({kind:'apply',arity:1,run:value=>{const n=Math.trunc(value);if(!Number.isFinite(n)||n<1||n>255)fail(illegal,'Invalid INSTR position');return n;}});consume(44);}
      stringExpression();consume(44);stringExpression();consume(41);
      code.push({kind:'apply',arity:3,run:stringInstr});return;
    }
    for(const name of ['FIX','CSNG','CDBL','LOC','LOF','INP','DSKF'])if(rawCall(name)) {
      const callback=name==='INP'?portInput:name==='DSKF'?diskFree:(name==='LOC'||name==='LOF')?value=>filePosition(name,value):value=>scalarConversion(name,value);
      if((name==='INP'&&typeof portInput!=='function')||(name==='DSKF'&&typeof diskFree!=='function')||((name==='LOC'||name==='LOF')&&typeof filePosition!=='function')||(['FIX','CSNG','CDBL'].includes(name)&&typeof scalarConversion!=='function'))throw new SyntaxError('Numeric function callback unavailable');
      pos+=name.length;consume(40);imp();consume(41);
      code.push({kind:'apply',arity:1,run:callback});return;
    }
    if(systemValues.has(c)) {
      if(typeof systemValue!=='function')throw new SyntaxError('System value callback unavailable');
      const token=c;pos++;code.push({kind:'evaluate',run:()=>systemValue(token)});return;
    }
    if(c===184){
      if(typeof numericFunction!=='function')throw new SyntaxError('POS callback unavailable');
      pos++;consume(40);if(isStringStart()&&!hasStringRelation())stringExpression();else imp();consume(41);
      code.push({kind:'apply',arity:1,run:value=>numericFunction(c,value)});return;
    }
    if(unaryFunctions.has(c)) {
      if(typeof numericFunction!=='function')throw new SyntaxError('Numeric function callback unavailable');
      const token=c;pos++;consume(40);imp();consume(41);
      code.push({kind:'apply',arity:1,run:value=>numericFunction(token,value)});return;
    }
    if(c===T.RND) {
      if(typeof random!=='function')throw new SyntaxError('RND callback unavailable');
      pos++;consume(40);imp();consume(41);
      code.push({kind:'apply',arity:1,run:random});return;
    }
    if(c===T.LEN||c===T.ASC||c===196) {
      const fn=c;pos++;consume(40);stringExpression();consume(41);
      code.push({kind:'apply',arity:1,run:text=>{
        if(!(text instanceof Uint8Array))throw new TypeError('Expected BASIC string bytes');
        if(fn===196){if(typeof stringVal!=='function')throw new Error('VAL callback unavailable');return stringVal(text);}
        if(fn===T.ASC&&!text.length)fail(illegal,'ASC requires a character');
        return fn===T.LEN?text.length:text[0];
      }});return;
    }
    if(c===38) {
      pos++;const prefix=peek();if(prefix!==72&&prefix!==66)throw new SyntaxError('Unsupported numeric base');pos++;
      let digits='';for(;;){const ch=peek();if(prefix===72 ? (ch>=48&&ch<=57)||(ch>=65&&ch<=70) : ch===48||ch===49){digits+=String.fromCharCode(ch);pos++;if(digits.length>16)throw new RangeError('Invalid numeric literal');}else break;}
      if(!digits)throw new SyntaxError('Invalid numeric literal');const value=parseInt(digits,prefix===72?16:2);if(value>65535)fail(illegal,'Invalid numeric literal');
      code.push({kind:'value',value:value>32767?value-65536:value});return;
    }
    if((c>=48&&c<=57)||c===46) {
      let text='',seenE=false;
      while(text.length+1<96){c=peek();if((c>=48&&c<=57)||c===46){text+=String.fromCharCode(c);pos++;continue;}
        if(!seenE&&(c===69||c===101)){seenE=true;text+='E';pos++;c=peek();if(c===43||c===45||c===T.PLUS||c===T.MINUS){text+=(c===T.PLUS?'+':c===T.MINUS?'-':String.fromCharCode(c));pos++;}continue;}break;}
      const parsed=strtod(text);if(!text.length||parsed.end===0||parsed.end!==text.length)throw new SyntaxError('Invalid numeric literal');
      code.push({kind:'value',value:finite(parsed.value)});return;
    }
    if(typeof compileAtom==='function') {
      const atom=compileAtom(bytes,pos);
      if(atom && Number.isInteger(atom.next) && atom.next>pos && atom.next<=bytes.length && typeof atom.run==='function') {
        pos=atom.next;
        if(peek()===40) {
          if(typeof atom.prepareArray!=='function'||typeof validateIndex!=='function')throw new SyntaxError('Array callback unavailable');
          code.push({kind:'evaluate',run:atom.prepareArray});pos++;let count=0;
          do {if(++count>255)throw new RangeError('Too many array dimensions');imp();code.push({kind:'apply',arity:1,run:validateIndex});if(peek()!==44)break;pos++;} while(true);
          consume(41);code.push({kind:'apply',arity:count+1,run:(read,...indices)=>read(...indices)});return;
        }
        code.push({kind:'evaluate',run:atom.run});return;
      }
    }
    throw new SyntaxError('Unsupported numeric expression atom');
  }
  function unary() {
    const c=peek();if(c===T.PLUS||c===43||c===T.MINUS||c===45){pos++;unary();if(c===T.MINUS||c===45)code.push({kind:'apply',arity:1,run:value=>finite(-value)});return;}
    power();
  }
  function signedPrimary() {
    const c=peek();if(c===T.PLUS||c===43||c===T.MINUS||c===45){pos++;signedPrimary();if(c===T.MINUS||c===45)code.push({kind:'apply',arity:1,run:value=>finite(-value)});return;}primary();
  }
  function power() {
    primary();while(peek()===T.POW){pos++;signedPrimary();code.push({kind:'apply',arity:2,run:(a,b)=>{const result=Math.pow(a,b);if(Number.isNaN(result))fail(illegal,'Invalid power');return finite(result);}});}
  }
  function product() {
    unary();for(;;){const op=peek();if(op!==T.MUL&&op!==T.DIV)return;pos++;unary();
      code.push({kind:'apply',arity:2,run:(a,b)=>{if(op===T.DIV&&b===0)fail(divideByZero,'Division by zero');const value=op===T.MUL?a*b:a/b;if(!Number.isFinite(value)||Math.abs(value)>=1e63)fail(overflow,'Numeric overflow');return value;}});
    }
  }
  function integerDivide() {
    product();while(peek()===92){pos++;product();code.push({kind:'apply',arity:2,run:(a,b)=>{a=integer(a);b=integer(b);if(b===0)fail(divideByZero,'Division by zero');return Math.trunc(a/b);}});}
  }
  function mod() {
    integerDivide();while(peek()===T.MOD){pos++;integerDivide();code.push({kind:'apply',arity:2,run:(a,b)=>{a=integer(a);b=integer(b);if(b===0)fail(divideByZero,'Division by zero');return a%b;}});}
  }
  function sum() {
    mod();for(;;){const op=peek();if(op!==T.PLUS&&op!==T.MINUS)return;pos++;mod();
      code.push({kind:'apply',arity:2,run:(a,b)=>finite(op===T.PLUS?a+b:a-b)});
    }
  }
  function relation() {
    const string=isStringStart();
    if(string)stringExpression();else sum();
    let bits=0;
    while([T.GT,T.EQ,T.LT].includes(peek())) {const op=bytes[pos++];bits|=op===T.GT?1:op===T.EQ?2:4;}
    if(!bits){if(string)throw new SyntaxError('String expression requires comparison');return;}
    if(string){
      if(!isStringStart())throw new SyntaxError('String comparison requires string operands');
      stringExpression();
      code.push({kind:'apply',arity:2,run:(a,b)=>{
        let cmp=0;for(let i=0;i<Math.min(a.length,b.length);i++){cmp=a[i]-b[i];if(cmp)break;}
        cmp ||= a.length-b.length;
        return ((cmp>0&&(bits&1))||(cmp===0&&(bits&2))||(cmp<0&&(bits&4)))?-1:0;
      }});
    }else{
      sum();code.push({kind:'apply',arity:2,run:(a,b)=>((a>b&&(bits&1))||(a===b&&(bits&2))||(a<b&&(bits&4)))?-1:0});
    }
  }
  function not(){if(peek()===T.NOT){pos++;not();code.push({kind:'apply',arity:1,run:value=>(~integer(value)<<16)>>16});return;}relation();}
  function bitwise(next,token,fn){next();while(peek()===token){pos++;next();code.push({kind:'apply',arity:2,run:(a,b)=>(fn(integer(a),integer(b))<<16)>>16});}}
  function and(){bitwise(not,T.AND,(a,b)=>a&b);}
  function or(){bitwise(and,T.OR,(a,b)=>a|b);}
  function xor(){bitwise(or,T.XOR,(a,b)=>a^b);}
  function eqv(){bitwise(xor,T.EQV,(a,b)=>~(a^b));}
  function imp(){bitwise(eqv,T.IMP,(a,b)=>(~a)|b);}
  if(resultKind==='string')stringExpression();else imp();
  skip();if(pos!==bytes.length)throw new SyntaxError('Unsupported expression tail');
  return createMsxExpressionFrames(code);
}
