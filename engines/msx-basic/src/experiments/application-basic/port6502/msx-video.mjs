// Minimal MSX1 SCREEN 2 view over the shared TMS9918 VRAM model.
// Tables: https://www.msx.org/wiki/SCREEN_2
import { VdpVram } from '../../../core/vdp-vram.mjs';
export function createMsxVideo() {
  const chip = new VdpVram();
  let textStride = 40, textMargin = 0;
  let screen2PatternBase=0,screen2ColorBase=0x2000;
  function screen2Bases(){return {pattern:screen2PatternBase,color:screen2ColorBase};}
  function setScreen2Bases(pattern,color,active=false){
    screen2PatternBase=pattern;screen2ColorBase=color;
    if(active){chip.writeRegister(3,(chip.state.registers[3]&0x7f)|(color>>>6));chip.writeRegister(4,(chip.state.registers[4]&3)|(pattern>>>11));}
  }
  // TMS9918: R4 selects the character pattern table in 2 KiB units.
  // MSX1 text modes default to $0800 (SCREEN 0) and $0000 (SCREEN 1).
  // The 80-column MSX2 text layout uses $1000.
  function screenText(mode, patternBytes, width=40, spriteSize=0, border=4, foreground=15) {
    const base=mode===1 ? 0 : width>40 ? 0x1000 : 0x0800;
    textStride=mode===1 ? 32 : width>40 ? 80 : 40;
    setTextColumns(width);
    chip.writeRegister(2,mode===1 ? 6 : 0);
    chip.writeRegister(4,base>>>11);
    // MSX1 PAL BIOS selects the sprite-pattern table at $3800 in SCREEN 1.
    if (mode===1) {
      chip.writeRegister(5,54); // MSX1 SCREEN 1 sprite attributes at $1B00
      chip.writeRegister(6,7);
      chip.writeRegister(7,border&15);
      // SCREEN 1 enables 16K VRAM, display and VDP interrupts; bits 0/1
      // retain the requested magnification and sprite size (MSX1 PAL).
      chip.writeRegister(1,0xe0|(spriteSize&3));
      for(let i=0;i<32;i++) {
        chip.writeVram(0x1b00+i*4,209);
        chip.writeVram(0x1b01+i*4,0);
        chip.writeVram(0x1b02+i*4,(spriteSize&2)?i*4:i);
        chip.writeVram(0x1b03+i*4,foreground&15);
      }
    }
    for(let i=0;i<0x800;i++)chip.writeVram(base+i,patternBytes[i]??0);
    const names=(chip.state.registers[2]&15)<<10;
    for(let i=0;i<textStride*24;i++)chip.writeVram((names+i)&0x3fff,32);
  }
  function setTextColumns(width) { textMargin=textStride===80 ? 0 : Math.floor((textStride-Math.min(width,textStride))/2); }
  function textNameAddress(column,row) { return (((chip.state.registers[2]&15)<<10)+row*textStride+textMargin+column)&0x3fff; }
  function readTextName(column,row) { return chip.readVram(textNameAddress(column,row)); }
  function writeTextName(column,row,value) { chip.writeVram(textNameAddress(column,row),value&255); }
  function textPatternByte(code,row) {
    return chip.readVram((((chip.state.registers[4]&7)<<11)+(code&255)*8+(row&7))&0x3fff);
  }
  function clearScreen2(foreground=15, background=4) {
    // MSX1 CLS clears pattern and colour tables, preserving name-table edits.
    for (let i=0;i<0x1800;i++) chip.writeVram((screen2PatternBase+i)&0x3fff,0);
    for (let i=0;i<0x1800;i++) chip.writeVram((screen2ColorBase+i)&0x3fff,background&15);
  }
  function screen2(spriteSize=0, foreground=15, background=4, border=background) {
    for (let i=0;i<0x1800;i++) chip.writeVram((screen2PatternBase+i)&0x3fff,0);
    for (let i=0;i<0x300;i++) chip.writeVram(0x1800+i,i&255);
    for (let i=0;i<0x1800;i++) chip.writeVram((screen2ColorBase+i)&0x3fff,background&15);
    for (let i=0;i<32;i++) {
      chip.writeVram(0x1b00+i*4,209);
      chip.writeVram(0x1b01+i*4,0);
      chip.writeVram(0x1b02+i*4,(spriteSize&2)?i*4:i);
      chip.writeVram(0x1b03+i*4,foreground&15);
    }
    for (const [i,v] of [2,0xe0|(spriteSize&3),6,0x7f|(screen2ColorBase>>>6),3|(screen2PatternBase>>>11),54,7,border&15].entries()) chip.writeRegister(i,v);
  }
  function setSpriteSize(spriteSize,foreground=15) {
    chip.writeRegister(1,(chip.state.registers[1]&0xfc)|(spriteSize&3));
    const base=(chip.state.registers[5]&127)*128;
    for(let i=0;i<32;i++) {
      chip.writeVram((base+i*4)&0x3fff,209);
      chip.writeVram((base+i*4+2)&0x3fff,(spriteSize&2)?i*4:i);
      chip.writeVram((base+i*4+3)&0x3fff,foreground&15);
    }
  }
  function read(address) { return chip.readVram(address&0x3fff); }
  function write(address,value) { chip.writeVram(address&0x3fff,value); }
  function register(index,value) { if(value===undefined) return chip.state.registers[index]; chip.writeRegister(index,value); }
  // SPRITE$ uses the active sprite pattern table (VDP register 6); for 16×16
  // each BASIC pattern comprises four consecutive 8-byte hardware patterns.
  function readSpritePattern(index, size) {
    const length = size & 2 ? 32 : 8;
    const address = ((chip.state.registers[6] & 7) * 0x800 + index * length) & 0x3fff;
    return Uint8Array.from({length}, (_, i) => read(address + i));
  }
  function writeSpritePattern(index, size, bytes) {
    const length = size & 2 ? 32 : 8;
    const address = ((chip.state.registers[6] & 7) * 0x800 + index * length) & 0x3fff;
    for (let i=0;i<length;i++) write(address+i,bytes[i] ?? 0);
  }
  function spritePosition(index) {
    const base=(chip.state.registers[5]&127)*128+index*4;
    const y=read(base), x=read(base+1), flags=read(base+3);
    return {x:x-((flags&128)?32:0), y:y>224?y-256:y};
  }
  function spriteStyle(index) {
    const base=(chip.state.registers[5]&127)*128+index*4;
    const pattern=read(base+2), color=read(base+3)&15;
    return {color,pattern:(chip.state.registers[1]&2) ? pattern>>2 : pattern};
  }
  function putSprite(index,x,y,color,pattern,{preservePosition=false,preservePattern=false}={}) {
    const base=(chip.state.registers[5]&127)*128+index*4;
    const earlyClock=preservePosition ? read(base+3)&128 : (x<0?128:0);
    if(!preservePosition) { write(base,y&255); write(base+1,(x<0?x+32:x)&255); }
    if(!preservePattern) write(base+2,(chip.state.registers[1]&2) ? (pattern<<2)&255 : pattern);
    write(base+3,color|earlyClock);
  }
  // Detect overlaps in opaque, visible sprite pixels (screen 1-3 approximation).
  function hasSpriteCollision() {
    const regs=chip.state.registers, attr=(regs[5]&127)*128, base=(regs[6]&7)*0x800;
    const size=(regs[1]&2)?16:8, magnify=(regs[1]&1)?2:1, occupied=new Uint8Array(256*192), perLine=new Uint8Array(192);
    for(let i=0;i<32;i++) {
      let sy=read(attr+i*4); if(sy===208) break; if(sy>208)sy-=256; sy++;
      let sx=read(attr+i*4+1), pat=read(attr+i*4+2), color=read(attr+i*4+3);
      if(color&128)sx-=32; if(size===16)pat&=252;
      const permitted=new Uint8Array(192);
      for(let py=Math.max(0,sy);py<Math.min(192,sy+size*magnify);py++) permitted[py]=perLine[py]++<4?1:0;
      for(let y=0;y<size;y++)for(let x=0;x<size;x++) {
        const tile=size===16?((x>>3)*2+(y>>3)):0;
        if(!(read(base+(pat+tile)*8+(y&7))&(128>>(x&7))))continue;
        for(let dy=0;dy<magnify;dy++)for(let dx=0;dx<magnify;dx++){
          const px=sx+x*magnify+dx,py=sy+y*magnify+dy;
          if(px<0||px>=256||py<0||py>=192||!permitted[py])continue;
          const pos=py*256+px;if(occupied[pos])return true;occupied[pos]=1;
        }
      }
    }
    return false;
  }
  // Complete active-frame status as observed in the MSX1 WebMSX oracle.
  // The fifth sprite is the first one on the first overfull scanline; the
  // empty-list index / end marker is returned when there is no overflow.
  function frameStatus() {
    const regs=chip.state.registers, attr=(regs[5]&127)*128;
    const height=((regs[1]&2)?16:8)*((regs[1]&1)?2:1);
    const ys=[];let end=31;
    for(let i=0;i<32;i++) {const y=read(attr+i*4);if(y===208){end=i;break;}ys.push(y);}
    let fifth=-1;
    for(let line=0;line<192 && fifth<0;line++) {
      let count=0;
      for(let i=0;i<ys.length;i++) if(((line-ys[i]-1)&255)<height && ++count===5) {fifth=i;break;}
    }
    return 0x80 | (hasSpriteCollision()?0x20:0) | (fifth<0?end:0x40|fifth);
  }
  // Composite onto palette indices; 255 remains transparent for overlays.
  function renderSprites(out) {
    const regs=chip.state.registers;
    const attr=(regs[5]&127)*128, spriteBase=(regs[6]&7)*0x800;
    const size=(regs[1]&2)?16:8, magnify=(regs[1]&1)?2:1;
    let last=31; for(let i=0;i<32;i++) if(read(attr+i*4)===208) {last=i-1;break;}
    const lineCount=new Uint8Array(192), visible=Array.from({length:32},()=>new Uint8Array(192));
    for(let i=0;i<=last;i++) {let sy=read(attr+i*4);if(sy>208)sy-=256;sy++;
      for(let py=Math.max(0,sy);py<Math.min(192,sy+size*magnify);py++) if(lineCount[py]++<4)visible[i][py]=1;}
    for(let i=last;i>=0;i--) {
      let sy=read(attr+i*4);
      if(sy>208) sy-=256; sy++;
      let sx=read(attr+i*4+1), pat=read(attr+i*4+2), color=read(attr+i*4+3);
      if(color&128) sx-=32; color&=15; if(!color) continue;
      if(size===16) pat&=252;
      for(let y=0;y<size;y++) for(let x=0;x<size;x++) {
        const tile=(size===16?((x>>3)*2+(y>>3)):0);
        if(!(read(spriteBase+(pat+tile)*8+(y&7))&(128>>(x&7)))) continue;
        for(let dy=0;dy<magnify;dy++) for(let dx=0;dx<magnify;dx++) {
          const px=sx+x*magnify+dx, py=sy+y*magnify+dy;
          if(px>=0&&px<256&&py>=0&&py<192&&visible[i][py]) out[py*256+px]=color;
        }
      }
    }
    return out;
  }
  function spritePixels() {
    const out=new Uint8Array(256*192);out.fill(255);
    return renderSprites(out);
  }
  function pixels() {
    const out=new Uint8Array(256*192), regs=chip.state.registers;
    if (!(regs[1]&0x40)) { out.fill(regs[7]&15); return out; }
    const names=(regs[2]&15)*0x400, pattern=(regs[4]&4)*0x800, color=(regs[3]&0x80)*64;
    const patternMask=((regs[4]&3)<<11)|0x7ff, colorMask=((regs[3]&0x7f)<<6)|0x3f;
    for(let y=0;y<192;y++) for(let x=0;x<256;x++) {
      const character=read(names+(y>>3)*32+(x>>3));
      const off=((y>>6)*2048)+(character*8)+(y&7);
      const bits=read(pattern+(off&patternMask)), colors=read(color+(off&colorMask));
      const ink=(bits & (0x80>>(x&7))) ? colors>>4 : colors&15;
      out[y*256+x]=ink || (regs[7]&15);
    }
    renderSprites(out);
    return out;
  }
  return {chip,screenText,setSpriteSize,setTextColumns,textNameAddress,readTextName,writeTextName,textPatternByte,screen2,screen2Bases,setScreen2Bases,clearScreen2,read,write,register,readSpritePattern,writeSpritePattern,spritePosition,spriteStyle,putSprite,pixels,spritePixels,hasSpriteCollision,frameStatus};
}
