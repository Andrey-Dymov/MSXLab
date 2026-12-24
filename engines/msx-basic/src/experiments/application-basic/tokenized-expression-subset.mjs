// Tokenize a limited expression into explicit writer fragments. This does not
// validate expression grammar and must not be used as a general BASIC parser.
const binaryWords = new Set(['AND','OR','XOR','EQV','IMP','MOD','NOT']);
const atomicKeywords = new Set(['INKEY$','ERR','ERL','CSRLIN','TIME']);
const unaryFunctions = new Set(['SGN','INT','ABS','SQR','RND','SIN','LOG','EXP','COS','TAN','ATN','FRE','INP','POS','LEN','STR$','VAL','ASC','CHR$','PEEK','VPEEK','SPACE$','OCT$','HEX$','LPOS','BIN$','CINT','CSNG','CDBL','FIX','STICK','STRIG','PDL','PAD','DSKF','FPOS','CVI','CVS','CVD','EOF','LOC','LOF','MKI$','MKS$','MKD$','VDP']);
const multiFunctions = new Map([['LEFT$', [2,2]], ['RIGHT$', [2,2]], ['MID$', [2,3]], ['INSTR', [2,3]], ['STRING$', [2,2]], ['POINT', [2,2]]]);
const reservedWords = new Set(['END','FOR','NEXT','DATA','INPUT','DIM','READ','LET','GOTO','RUN','IF','RESTORE','GOSUB','RETURN','REM','STOP','PRINT','ON','TO','THEN','ELSE','STEP','FN','USR']);

export function lexMsxExpressionSubset(text) {
  if (typeof text !== 'string') throw new TypeError('Expected expression text');
  const parts = [];
  let pos = 0;
  while (pos < text.length) {
    const tail = text.slice(pos);
    let m;
    if ((m = /^ +/.exec(tail))) {
      parts.push({kind:'syntax',value:m[0]});
    } else if ((m = /^"([^"\r\n]*)"/.exec(tail))) {
      parts.push({kind:'string',value:m[1]});
    } else if ((m = /^&([HhOo])([A-Za-z0-9]+)/.exec(tail))) {
      const radix = m[1].toUpperCase() === 'H' ? 16 : 8;
      if (!(radix === 16 ? /^[0-9A-Fa-f]+$/ : /^[0-7]+$/).test(m[2])) throw new SyntaxError('Invalid radix literal');
      const value = Number.parseInt(m[2], radix);
      if (!Number.isSafeInteger(value) || value > 65535) throw new RangeError('Unsupported radix literal');
      parts.push({kind:'radix',value,radix});
    } else if ((m = /^\d+/.exec(tail))) {
      const value = Number(m[0]);
      if (!Number.isSafeInteger(value) || value > 32767 || /^[A-Za-z0-9_.!#$%]/.test(tail.slice(m[0].length))) throw new RangeError('Unsupported numeric literal');
      parts.push({kind:'integer',value});
    } else if ((m = /^[A-Za-z][A-Za-z0-9]*[%!#$]?/.exec(tail))) {
      const word = m[0].toUpperCase();
      if (binaryWords.has(word) || unaryFunctions.has(word) || multiFunctions.has(word) || atomicKeywords.has(word)) parts.push({kind:'keyword',value:word});
      else if (reservedWords.has(word) || !/^[A-Z][A-Z0-9]?[%!#$]?$/.test(word)) throw new SyntaxError('Unsupported identifier or keyword');
      else parts.push({kind:'syntax',value:word});
    } else if ((m = /^(<=|>=|<>)/.exec(tail))) {
      parts.push({kind:'comparison',value:m[0]});
    } else if ((m = /^[=<>+*/^\\-]/.exec(tail))) {
      parts.push({kind:'keyword',value:m[0]});
    } else if ((m = /^[(),]/.exec(tail))) {
      parts.push({kind:'syntax',value:m[0]});
    } else {
      throw new SyntaxError('Unsupported expression token');
    }
    pos += m[0].length;
  }
  return parts;
}

// Small expression grammar; arbitrary function forms remain unsupported.
export function parseMsxScalarExpressionSubset(text) {
  const parts = lexMsxExpressionSubset(text);
  let needOperand = true;
  let lastWasVariable = false;
  const frames = [];
  let expectFunctionParen = null;
  const binary = new Set(['+','-','*','/','\\','^','=','<','>','AND','OR','XOR','EQV','IMP','MOD']);
  for (const part of parts) {
    if (part.kind === 'syntax' && /^ +$/.test(part.value)) continue;
    const value = part.value;
    if (expectFunctionParen) {
      if (part.kind !== 'syntax' || value !== '(') throw new SyntaxError('Function requires parentheses');
      const bounds = unaryFunctions.has(expectFunctionParen) ? [1,1] : multiFunctions.get(expectFunctionParen);
      frames.push({bounds, count:1}); expectFunctionParen = null; continue;
    }
    if (needOperand) {
      if (part.kind === 'keyword' && (unaryFunctions.has(value) || multiFunctions.has(value))) { expectFunctionParen = value; continue; }
      if (part.kind === 'keyword' && atomicKeywords.has(value)) { needOperand = false; lastWasVariable = false; continue; }
      if (part.kind === 'keyword' && ['+','-','NOT'].includes(value)) continue;
      if (part.kind === 'syntax' && value === '(') { frames.push({bounds:null, count:1}); continue; }
      if (part.kind === 'integer' || part.kind === 'radix' || part.kind === 'string' || (part.kind === 'syntax' && /^[A-Z][A-Z0-9]?[%!#$]?$/.test(value))) { lastWasVariable = part.kind === 'syntax'; needOperand = false; continue; }
      throw new SyntaxError('Expected expression operand');
    }
    if (part.kind === 'syntax' && value === '(' && lastWasVariable) { frames.push({bounds:[1,2], count:1}); needOperand = true; lastWasVariable = false; continue; }
    if (part.kind === 'syntax' && value === ',' && frames.length && frames.at(-1).bounds) {
      if (++frames.at(-1).count > frames.at(-1).bounds[1]) throw new SyntaxError('Too many function arguments');
      needOperand = true; lastWasVariable = false; continue;
    }
    if (part.kind === 'syntax' && value === ')' && frames.length) {
      const frame = frames.pop();
      if (frame.bounds && frame.count < frame.bounds[0]) throw new SyntaxError('Missing function argument');
      lastWasVariable = false;
      continue;
    }
    if ((part.kind === 'keyword' && binary.has(value)) || (part.kind === 'comparison' && ['<=','>=','<>'].includes(value))) { needOperand = true; lastWasVariable = false; continue; }
    throw new SyntaxError('Expected expression operator');
  }
  if (needOperand || frames.length !== 0 || expectFunctionParen) throw new SyntaxError('Incomplete expression');
  return parts;
}

export function parseMsxPrintListSubset(text) {
  if (typeof text !== 'string') throw new TypeError('Expected PRINT list');
  const parts = [];
  let start = 0, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === '(') depth++;
    else if (!quoted && char === ')') depth--;
    else if (!quoted && depth === 0 && (char === ',' || char === ';')) {
      const item = text.slice(start, i);
      if (!item.trim()) throw new SyntaxError('Empty PRINT list item is unsupported');
      parts.push(...parseMsxScalarExpressionSubset(item), {kind:'syntax',value:char});
      start = i + 1;
    }
    if (depth < 0) throw new SyntaxError('Unmatched parenthesis');
  }
  if (quoted || depth !== 0) throw new SyntaxError('Unterminated PRINT list');
  const tail = text.slice(start);
  if (tail.trim()) parts.push(...parseMsxScalarExpressionSubset(tail));
  else if (start === 0) throw new SyntaxError('Empty PRINT list');
  else if (tail) parts.push({kind:'syntax',value:tail});
  return parts;
}

export function parseMsxArgumentListSubset(text, maxArguments, minArguments = 1, allowOmitted = false) {
  if (typeof text !== 'string') throw new TypeError('Expected argument list');
  if (!Number.isInteger(maxArguments) || !Number.isInteger(minArguments) || minArguments < 1 || minArguments > maxArguments) throw new RangeError('Invalid argument limit');
  const items = [];
  let start = 0, depth = 0, quoted = false;
  for (let i = 0; i < text.length; i++) {
    const char = text[i];
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === '(') depth++;
    else if (!quoted && char === ')') depth--;
    else if (!quoted && depth === 0 && char === ',') { items.push(text.slice(start,i)); start = i+1; }
    if (depth < 0) throw new SyntaxError('Unmatched parenthesis');
  }
  if (quoted || depth !== 0) throw new SyntaxError('Unterminated argument list');
  items.push(text.slice(start));
  if (items.length < minArguments || items.length > maxArguments || (!allowOmitted && items.some(item => !item.trim())) || items.every(item => !item.trim())) throw new SyntaxError('Unsupported argument count');
  return items.flatMap((item,index) => {
    const body = item.trim() ? parseMsxScalarExpressionSubset(item) : item ? [{kind:'syntax',value:item}] : [];
    return index ? [{kind:'syntax',value:','}, ...body] : body;
  });
}
