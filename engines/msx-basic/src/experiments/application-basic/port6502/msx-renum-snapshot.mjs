// Read a bounded snapshot of the hosted BASIC program without mutating memory.
// This validates the current port's linked-line representation, not MSX ROMs.
export function snapshotRenumProgram(memory,startAddress,endExclusive) {
  if(!(memory instanceof Uint8Array)||memory.length!==65536||!Number.isInteger(startAddress)||!Number.isInteger(endExclusive)||startAddress<0||endExclusive>65536||startAddress+2>endExclusive)throw new TypeError('Expected BASIC memory and valid program bounds');
  const read16=p=>memory[p]|(memory[p+1]<<8),lines=[];
  let address=startAddress,previous=-1;
  for(;;){
    if(address+2>endExclusive)throw new RangeError('Truncated BASIC line link');
    const next=read16(address);
    if(next===0){
      if(address+2!==endExclusive)throw new RangeError('Unexpected bytes after BASIC program');
      return lines;
    }
    if(next<address+5||next+2>endExclusive)throw new RangeError('Invalid BASIC line link');
    const number=read16(address+2);
    if(number>65529||number<=previous)throw new RangeError('Invalid BASIC line ordering');
    if(memory[next-1]!==0)throw new RangeError('BASIC line has no terminator');
    const body=memory.slice(address+4,next-1);
    if(body.includes(0))throw new RangeError('Premature BASIC line terminator');
    lines.push({number,body});previous=number;address=next;
  }
}
