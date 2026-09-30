import { decodeDuadAt } from './decoder.mjs';
import { hexLiteral } from './base.mjs';
import { Symbols } from './symbols.mjs';
import { consumeTypedRange, findTypedRange } from './data-listing.mjs';
const signedOffset = n => n & 65535;
const normalizeRanges = ranges => ranges.map(r => ({ ...r, start: r.start ?? r.address, end: r.end }));
const check = (memory,start,end) => {
  if(memory.length!==65536||!Number.isInteger(start)||!Number.isInteger(end)||start<0||end>65535||start>end)throw new RangeError('Expected 64KiB memory and inclusive ascending range');
};
/** DUAD command1: clear ALL symbols, skip typed data, collect permitted address operands. */
export function collectSymbols(memory, options) {
  const {start,end,offset=0,symbolRanges=[],typedRanges=[],symbolizeImmediate16=false,limit=65536}=options;
  check(memory,start,end);
  const symbols=new Symbols({...options,symbolRanges:normalizeRanges(symbolRanges)});
  symbols.clear();
  const types=normalizeRanges(typedRanges),instructions=[],quirks=[];
  let address=start,reason='end';
  while(address<=end&&instructions.length<limit){
    const range=findTypedRange(address,types);
    if(range){address=range.end+1;continue;}
    const decoded=decodeDuadAt(memory,address,{offset,symbolizeImmediate16,formatAddress(value){symbols.collect(value);return '';}});
    instructions.push(decoded);
    if(symbols.failed){reason='symbol-table-overflow';break;}
    const original=decoded.originalCursor??decoded.nextAddress;
    if(original<=address){reason='original-cursor-did-not-advance';quirks.push(...(decoded.quirks??[]));address=original;break;}
    address=original;
  }
  if(instructions.length>=limit&&address<=end)reason='limit';
  return {symbols:symbols.records(),instructions,nextAddress:address,reason,quirks,success:!symbols.failed};
}
function prettyInstruction(text){
  const split=text.indexOf('\t');if(split<0)return text;
  return text.slice(0,split)+' '.repeat(Math.max(1,5-split))+text.slice(split+1);
}
function withLabel(text,label,sourceMode){
  if(sourceMode)return label?label+':\t'+text:'\t'+text;
  return (label?label+':'+' '.repeat(Math.max(0,6-label.length)):'       ')+prettyInstruction(text);
}
function displayRow(row,memory,offset,sourceMode){
  if(sourceMode)return row.text;
  if(row.showAddress){
    const field=row.reserved?'        ':row.bytes.map(v=>v.toString(16).toUpperCase().padStart(2,'0')).join('')+'  '.repeat(Math.max(0,4-row.bytes.length));
    return row.address.toString(16).toUpperCase().padStart(4,'0')+':'+field+' '+row.text;
  }
  return '              '+row.text;
}
/** DUAD command2 / W: second pass with existing symbols, ORG/EQU/END and typed data. */
export function generateListing(memory, options) {
  const {start,end,offset=0,symbolRanges=[],typedRanges=[],sourceMode=true,symbolizeImmediate16=false,limit=65536}=options;
  check(memory,start,end);
  const symbols=new Symbols({...options,symbolRanges:normalizeRanges(symbolRanges)}),types=normalizeRanges(typedRanges),rows=[];
  const add=row=>{row.rawText=row.text;row.logicalText??=row.text;row.outputText=displayRow(row,memory,offset,sourceMode);rows.push(row);};
  const plain=(text,kind)=>add({address:start,bytes:[],length:0,text,kind,showAddress:false});
  plain((sourceMode?'\tORG\t':'       ORG  ')+hexLiteral(start,4),'org');plain(';','separator');
  if(sourceMode){
    let external=false;
    for(const record of symbols.records())if(record.address<start||record.address>end){plain(symbols.format(record.address)+'\tEQU\t'+hexLiteral(record.address,4),'equ-external');external=true;}
    if(external)plain(';','separator');
  }
  let address=start,reason='end',instructionCount=0,pendingSeparator=false;
  while(address<=end&&instructionCount<limit){
    pendingSeparator=false;
    const range=findTypedRange(address,types);
    if(range){
      const block=consumeTypedRange(memory,address,range,{offset,symbols:symbols.records(),sourceMode,limitEnd:end,});
      for(const row of block.rows){
        if(row.equ){add({...row,kind:'equ-data-byte',logicalText:row.text,text:row.originalText??(sourceMode?row.text:row.text.replace('\t',' '.repeat(Math.max(0,7-row.label.length))).replace('\t','  ')),showAddress:false});continue;}
        const label=symbols.lookup(row.address)?symbols.format(row.address):null;
        add({...row,kind:'data',directiveText:row.text,logicalText:withLabel(row.text,label,sourceMode),text:row.originalText??withLabel(row.text,label,sourceMode),showAddress:true});
      }
      instructionCount+=block.rows.filter(r=>!r.equ).length;
      if(block.nextAddress<=address){reason='typed-range-did-not-advance';break;}
      address=block.nextAddress;continue;
    }
    const decoded=decodeDuadAt(memory,address,{offset,symbolizeImmediate16,formatAddress:v=>symbols.format(v)});
    const label=symbols.lookup(address)?symbols.format(address):null;
    add({...decoded,text:withLabel(decoded.text,label,sourceMode),kind:'instruction',showAddress:true});instructionCount++;
    pendingSeparator=[0xc9,0xe9,0xc3,0x18].includes(decoded.bytes[0]);
    if(pendingSeparator)plain(';','separator');
    const original=decoded.originalCursor??decoded.nextAddress;
    if(original<address){reason='original-cursor-moved-backwards';address=original;break;}
    for(let a=address+1;a<original;a++)if(symbols.lookup(a)){
      const name=symbols.format(a),distance=original-a;
      const text=sourceMode?name+'\tEQU\t$-'+distance.toString(16).toUpperCase().padStart(2,'0'):name+' '.repeat(Math.max(0,7-name.length))+'EQU  $-'+distance.toString(16).toUpperCase().padStart(2,'0');
      add({address:a,bytes:[],length:0,text,kind:'equ-instruction-byte',showAddress:false});
      plain(';','separator');pendingSeparator=false;
    }
    if(original<=address){reason='original-cursor-did-not-advance';address=original;break;}
    address=original;
  }
  if(instructionCount>=limit&&address<=end)reason='limit';
  if(pendingSeparator)plain(';','separator');
  plain(sourceMode?'\tEND':'       END','end');
  return {rows,text:rows.map(r=>r.outputText).join('\n'),sourceText:rows.map(r=>r.logicalText).join('\n'),rawText:rows.map(r=>r.rawText).join('\n'),symbols:symbols.records(),nextAddress:address,reason,instructionCount};
}
/** Explicitly destructive first pass followed by the second pass over its new symbols. */
export function analyzeAndList(memory,options){const collected=collectSymbols(memory,options);return {collected,listing:generateListing(memory,{...options,symbols:collected.symbols})};}
