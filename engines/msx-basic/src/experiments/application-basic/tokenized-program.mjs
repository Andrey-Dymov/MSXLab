// Decode a serialized MSX BASIC program without executing it or loading a ROM.
import {parseTokenizedContainer} from './tokenized-container.mjs';
import {decodeMsxTokenizedLine} from './msx-tokenized-line.mjs';

export class TokenizedProgramLineError extends Error {
  constructor(line, offset, cause) {
    super(`BASIC line ${line} (offset ${offset}): ${cause.message}`, {cause});
    this.name='TokenizedProgramLineError';this.line=line;this.offset=offset;
  }
}

function decodeProgram(input,displayDouble) {
  const parsed=parseTokenizedContainer(input), lines=[], unresolvedReferences=[];
  for(const entry of parsed.lines) {
    let text;
    const formatLinePointer=displayDouble ? address => {
      unresolvedReferences.push({line:entry.number,address});
      return `⟦адрес $${address.toString(16).toUpperCase().padStart(4,'0')}⟧`;
    } : undefined;
    try { text=decodeMsxTokenizedLine(entry.body,{displayDouble,formatLinePointer}); }
    catch(error) { throw new TokenizedProgramLineError(entry.number,entry.offset,error); }
    lines.push({number:entry.number,text,offset:entry.offset});
  }
  return {source:lines.map(({number,text})=>`${number} ${text}`).join('\n')+(lines.length?'\n':''),lines,warnings:parsed.warnings,endOffset:parsed.endOffset,...(displayDouble?{unresolvedReferences}:{})};
}

// Explicitly read-only result: do not feed this source to the interpreter.
export function inspectTokenizedProgramForDisplay(input) {
  return {...decodeProgram(input,true),executable:false,originalBytes:input.slice()};
}
export function decodeTokenizedProgram(input) { return decodeProgram(input,false); }
