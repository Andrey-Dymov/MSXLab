// SCREEN 2 GRP: graphics channel. Pattern bytes come from the selected
// character generator; drawing uses the same VRAM pixel logic as PSET.
import {createCharset} from '../charset.mjs';
import {setGraphicsPosition,setScreen2Pixel} from './msx-graphics.mjs';

export function createMsxGrp({state,characterPatterns,onChange}) {
  const charset=createCharset();
  if(characterPatterns !== undefined) charset.setTable(characterPatterns);
  const font=charset.bytes();
  return {
    write(byte) {
      byte &= 255;
      if ((state.screenMode??0)!==2 || !state.msxVideo) {
        state.services.FCERR();
        throw new Error('GRP requires SCREEN 2');
      }
      let {x,y}=state.graphicsCursor??{x:0,y:0};
      if(byte===13) setGraphicsPosition(state,0,y+8>=192?0:y+8);
      // MSX1 GRP advances on CR; a bare LF has no cursor effect.
      else if(byte===10) { /* ignored */ }
      else if(byte>=32) {
        const color=state.colors?.[0]??15;
        let changed=false;
        for(let row=0;row<8;row++) {
          const pattern=font[byte*8+row];
          for(let column=0;column<8;column++) if(pattern & (0x80>>column))
            changed=setScreen2Pixel(state.msxVideo,x+column,y+row,color)||changed;
        }
        // MSX1 GRP advances by a character cell and wraps at the screen
        // edge; crossing the bottom edge starts again at the top.
        x+=8;
        if(x>=256) { x=0; y+=8; if(y>=192)y=0; }
        setGraphicsPosition(state,x,y);
        if(changed) onChange?.(state.msxVideo);
      }
      return true;
    },
    close() {},
  };
}
