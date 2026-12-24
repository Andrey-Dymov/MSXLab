// Build the FE binary-file container described by the MSX BASIC file-format
// specification. No file is written; the caller explicitly supplies the
// execution address because the BSAVE default has not yet been verified.
export function createBsaveImage({start,end,execute,readByte}) {
  const word=(value,name)=>{
    if(!Number.isInteger(value)||value<0||value>0xffff)throw new RangeError(`${name} must be a 16-bit address`);
    return value;
  };
  word(start,'start');word(end,'end');word(execute,'execute');
  if(end<start)throw new RangeError('end must not precede start');
  if(typeof readByte!=='function')throw new TypeError('readByte must be a function');
  const image=new Uint8Array(7+end-start+1);
  image.set([0xfe,start&255,start>>>8,end&255,end>>>8,execute&255,execute>>>8]);
  for(let address=start;address<=end;address++) {
    const value=readByte(address);
    if(!Number.isInteger(value)||value<0||value>255)throw new RangeError('readByte must return a byte');
    image[7+address-start]=value;
  }
  return image;
}
