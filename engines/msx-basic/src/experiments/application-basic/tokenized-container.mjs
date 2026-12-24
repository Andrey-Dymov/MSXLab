// Structural FF program reader; no decoding or execution. Stored pointers may
// be stale because MSX BASIC recalculates them during LOAD.
// https://www.msx.org/wiki/MSX-BASIC_file_formats
const word=(data,i)=>data[i]|(data[i+1]<<8);
const numericPayload=new Map([[0x0b,2],[0x0c,2],[0x0d,2],[0x0e,2],[0x0f,1],[0x1c,2],[0x1d,4],[0x1f,8]]);
export class TokenizedContainerError extends Error {
  constructor(message,offset) { super(`${message} (offset ${offset})`); this.name='TokenizedContainerError'; this.offset=offset; }
}
export function parseTokenizedContainer(input) {
  if (!(input instanceof Uint8Array)) throw new TypeError('Expected Uint8Array');
  const data=input, fail=(message,offset)=>{throw new TokenizedContainerError(message,offset);};
  if(data.length>65537)fail('Program exceeds 16-bit address space',data.length);
  if(data.length<3 || data[0]!==0xff)fail('Missing tokenized BASIC marker or end marker',0);
  const lines=[], warnings=[]; let offset=1, previous=-1, inferredBase=null;
  for (;;) {
    if(offset+2>data.length)fail('Truncated next-line pointer',offset);
    const link=word(data,offset);
    if(link===0) {
      for(let i=offset+2;i<data.length;i++) if(data[i]!==0 && data[i]!==0x1a)fail('Unexpected data after program end',i);
      return {lines,warnings,endOffset:offset+2};
    }
    if(offset+4>data.length)fail('Truncated line header',offset);
    const number=word(data,offset+2);
    if(number>65529 || number<=previous)fail('Invalid or non-increasing line number',offset+2);
    const start=offset, body=offset+4; let p=body, quoted=false, comment=false, inData=false;
    for (;;) {
      if(p>=data.length)fail('Unterminated BASIC line',p);
      const token=data[p++];
      if(token===0)break;
      if(comment)continue;
      if(token===0x22){quoted=!quoted;continue;}
      if(quoted)continue;
      if(token===0x3a){inData=false;continue;}
      if(inData)continue;
      if(token===0x8f){comment=true;continue;}
      if(token===0x84){inData=true;continue;}
      if(token===0x1e || token===0x10)fail('Unsupported internal numeric token',p-1);
      const size=numericPayload.get(token);
      if(size!==undefined){if(p+size>data.length)fail('Truncated numeric token',p-1);p+=size;continue;}
      if(token===0xff){if(p>=data.length || data[p]<0x80)fail('Truncated or invalid extended token',p-1);p++;}
    }
    // BASIC may accept an implicit closing quote at end of line.
    // The inferred origin is diagnostic only; LOAD can relocate addresses.
    if(inferredBase===null) inferredBase=link-p;
    else if(link!==((inferredBase+p)&0xffff))warnings.push({kind:'stale_pointer',offset:start,pointer:link});
    lines.push({number,offset:start,nextOffset:p,storedNext:link,body:data.slice(body,p-1)});
    previous=number;offset=p;
  }
}
