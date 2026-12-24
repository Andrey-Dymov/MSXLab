// String fields used by PRINT USING, based on the MSX BASIC PRINT description.
// This helper does not parse numeric fields or route PRINT output.
export function parseUsingStringField(format, offset=0) {
  if(typeof format!=='string' || !Number.isInteger(offset) || offset<0 || offset>=format.length)return null;
  if(format[offset]==='!')return {kind:'first',width:1,next:offset+1};
  if(format[offset]==='&')return {kind:'all',width:null,next:offset+1};
  if(format[offset]!=='\\')return null;
  let end=offset+1;
  while(format[end]===' ')end++;
  if(format[end]!=='\\')return null;
  return {kind:'fixed',width:end-offset+1,next:end+1};
}

export function formatUsingStringField(field,value) {
  if(!(value instanceof Uint8Array))throw new TypeError('Expected BASIC string bytes');
  if(field?.kind==='all')return value.slice();
  if(field?.kind==='first')return value.slice(0,1);
  if(field?.kind!=='fixed'||!Number.isInteger(field.width)||field.width<2)throw new TypeError('Invalid string format field');
  const result=new Uint8Array(field.width);result.fill(32);result.set(value.subarray(0,field.width));return result;
}

// Parses only the string-field subset. A null result means the caller must
// use another formatter; numeric and escaped formatting are never guessed.
export function parseUsingStringFormat(format) {
  if(typeof format!=='string')throw new TypeError('Expected format string');
  const parts=[];let literal='';
  const flush=()=>{if(literal){parts.push({kind:'literal',text:literal});literal='';}};
  for(let i=0;i<format.length;){
    const field=parseUsingStringField(format,i);
    if(field){flush();parts.push(field);i=field.next;continue;}
    if('#_\\*+$'.includes(format[i]))return null;
    literal+=format[i++];
  }
  flush();
  return parts.some(part=>part.kind!=='literal')?parts:null;
}

// Formats exactly one pass. Caller owns format repetition and output routing.
export function formatUsingStringPass(parts,values) {
  if(!Array.isArray(parts)||!Array.isArray(values))throw new TypeError('Expected parsed format and values');
  const out=[];let used=0;
  for(const part of parts){
    if(part.kind==='literal'){for(const ch of part.text){const c=ch.charCodeAt(0);if(c>255)throw new RangeError('Format character outside BASIC byte range');out.push(c);}continue;}
    if(used===values.length)break;
    out.push(...formatUsingStringField(part,values[used++]));
  }
  return {bytes:Uint8Array.from(out),used};
}

// Repeat a verified string-only format until all values have been consumed.
// Output routing, separators and trailing newline remain the caller's job.
export function formatUsingStrings(parts,values) {
  if(!Array.isArray(parts)||!parts.some(part=>part.kind!=='literal'))throw new TypeError('Expected parsed string format');
  if(!Array.isArray(values))throw new TypeError('Expected BASIC string values');
  const chunks=[];let consumed=0,total=0;
  while(consumed<values.length){
    const pass=formatUsingStringPass(parts,values.slice(consumed));
    if(pass.used===0)throw new Error('String format did not consume a value');
    chunks.push(pass.bytes);total+=pass.bytes.length;consumed+=pass.used;
  }
  const bytes=new Uint8Array(total);let offset=0;
  for(const chunk of chunks){bytes.set(chunk,offset);offset+=chunk.length;}
  return bytes;
}
