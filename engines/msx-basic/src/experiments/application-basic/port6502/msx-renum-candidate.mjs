// Build a candidate without mutating BASIC memory; reference coverage remains partial.
import {planRenum} from './msx-renum-plan.mjs';
import {rewriteRenumReferences} from './msx-renum-references.mjs';
import {scanRenumUnsupported} from './msx-renum-safety.mjs';

export function buildRenumCandidate(lines,params,{startAddress,maxEndAddress,extendedReferences=false}={}) {
  if(!Array.isArray(lines)||!Number.isInteger(startAddress)||startAddress<0||startAddress>65535||!Number.isInteger(maxEndAddress)||maxEndAddress<startAddress||maxEndAddress>65536)throw new TypeError('Expected program lines and valid memory bounds');
  for(const line of lines)if(!line || !(line.body instanceof Uint8Array) || line.body.includes(0))throw new TypeError('Expected nonzero tokenized line body');
  const mapping=planRenum(lines.map(line=>line.number),params),missing=[],blockers=[];
  const rewritten=lines.map(line=>{
    const result=rewriteRenumReferences(line.body,mapping,{extendedReferences}),number=mapping.get(line.number);
    for(const target of result.missing)missing.push({line:number,target});
    for(const issue of scanRenumUnsupported(line.body,{extendedReferences}))blockers.push({line:line.number,...issue});
    return {number,body:result.body};
  });
  let length=2;for(const line of rewritten)length+=5+line.body.length;
  if(startAddress+length>maxEndAddress||startAddress+length>65536)throw new RangeError('RENUM program does not fit memory bounds');
  const image=new Uint8Array(length);let offset=0;
  for(const line of rewritten){
    const next=startAddress+offset+5+line.body.length;
    if(next>65535)throw new RangeError('RENUM link exceeds address space');
    image[offset]=next&255;image[offset+1]=next>>>8;
    image[offset+2]=line.number&255;image[offset+3]=line.number>>>8;
    image.set(line.body,offset+4);offset+=5+line.body.length;
  }
  return {image,mapping,missing,blockers};
}
