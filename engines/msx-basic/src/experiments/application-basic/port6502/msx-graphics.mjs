// Shared SCREEN 2 pixel operations, matching the existing BIOS SETC model.
export function setGraphicsPosition(state,x,y) {
  state.graphicsCursor={x,y};
  if (state.MEM instanceof Uint8Array && state.MEM.length>=65536) {
    state.MEM[0xfcb7]=x&255; state.MEM[0xfcb8]=(x>>8)&255;
    state.MEM[0xfcb9]=y&255; state.MEM[0xfcba]=(y>>8)&255;
  }
}
export function setScreen2Pixel(video,x,y,color) {
  if(x<0 || x>255 || y<0 || y>191) return false;
  const offset=((y>>3)*256)+(x&0xf8)+(y&7),bases=video.screen2Bases?.()??{pattern:0,color:0x2000};
  const pattern=bases.pattern+offset,colorAddress=bases.color+offset, mask=0x80>>(x&7);
  const bits=video.read(pattern), attributes=video.read(colorAddress);
  const bg=attributes&15, fg=attributes>>4;
  if(color===bg) video.write(pattern,bits&~mask);
  else if(color===fg) video.write(pattern,bits|mask);
  else if((bits|mask)!==255) {
    video.write(pattern,bits|mask);
    video.write(colorAddress,(color<<4)|bg);
  } else {
    video.write(pattern,bits&~mask);
    video.write(colorAddress,(fg<<4)|color);
  }
  return true;
}

// BIOS NSETCX (LINE ...,BF) writes complete 8-pixel blocks as a zero
// pattern and the requested background colour. Partial blocks use one mask.
export function setScreen2Span(video,x0,x1,y,color) {
  if(y<0 || y>191 || x1<0 || x0>255) return false;
  x0=Math.max(0,x0);x1=Math.min(255,x1); if(x0>x1) return false;
  for(let block=x0&~7;block<=x1;block+=8) {
    const first=Math.max(x0,block)-block,last=Math.min(x1,block+7)-block;
    let mask=0; for(let x=first;x<=last;x++)mask|=0x80>>x;
    const offset=((y>>3)*256)+block+(y&7),bases=video.screen2Bases?.()??{pattern:0,color:0x2000};
    const address=bases.pattern+offset,colorAddress=bases.color+offset;
    if(mask===255) { video.write(address,0);video.write(colorAddress,color&15);continue; }
    const bits=video.read(address),attr=video.read(colorAddress),bg=attr&15,fg=attr>>4;
    if(color===bg) video.write(address,bits&~mask);
    else if(color===fg) video.write(address,bits|mask);
    else if((bits|mask)!==255) {video.write(address,bits|mask);video.write(colorAddress,(color<<4)|bg);}
    else {video.write(address,bits&~mask);video.write(colorAddress,(fg<<4)|color);}
  }
  return true;
}
