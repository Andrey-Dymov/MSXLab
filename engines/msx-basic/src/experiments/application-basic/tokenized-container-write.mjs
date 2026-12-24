import {parseTokenizedContainer} from './tokenized-container.mjs';

// Serialize already-encoded MSX line bodies. This does not translate source
// text or the application's internal 6502 tokens into MSX tokens.
export function writeTokenizedContainer(lines,{baseAddress=0x8001,includeFileMarker=true}={}) {
  if(!Array.isArray(lines))throw new TypeError('Expected an array of encoded BASIC lines');
  if(!Number.isInteger(baseAddress)||baseAddress<0||baseAddress>65535)throw new RangeError('Invalid BASIC base address');
  if(baseAddress+1>65535)throw new RangeError('Tokenized program exceeds the available address space');
  if(typeof includeFileMarker!=='boolean')throw new TypeError('includeFileMarker must be boolean');
  let total=0,previous=-1;
  for(const entry of lines) {
    if(!entry || !Number.isInteger(entry.number)||entry.number<0||entry.number>65529||entry.number<=previous)
      throw new RangeError('Line numbers must be increasing MSX BASIC line numbers');
    if(!(entry.body instanceof Uint8Array))throw new TypeError('Each line body must be an encoded Uint8Array');
    previous=entry.number;total+=5+entry.body.length;
    if(baseAddress+total+1>65535)throw new RangeError('Tokenized program exceeds the available address space');
  }
  const result=new Uint8Array(1+total+2);result[0]=255;let offset=1;
  for(const {number,body} of lines) {
    const next=baseAddress+(offset-1)+5+body.length;
    if(next===0)throw new RangeError('Invalid zero next-line pointer');
    result[offset]=next&255;result[offset+1]=next>>>8;result[offset+2]=number&255;result[offset+3]=number>>>8;
    result.set(body,offset+4);offset+=5+body.length;
  }
  // Reject embedded terminators and truncated numeric/extended tokens rather
  // than returning a container whose loaded boundaries differ from input.
  const parsed=parseTokenizedContainer(result);
  if(parsed.lines.length!==lines.length||parsed.warnings.length)throw new Error('Encoded line boundaries do not match the container');
  for(let i=0;i<lines.length;i++) {
    const actual=parsed.lines[i].body,expected=lines[i].body;
    if(actual.length!==expected.length || actual.some((value,j)=>value!==expected[j]))throw new Error('Encoded line body has an invalid terminator or payload');
  }
  return includeFileMarker?result:result.slice(1);
}
