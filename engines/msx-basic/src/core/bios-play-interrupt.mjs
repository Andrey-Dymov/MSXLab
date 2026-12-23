import { stepBiosPlayDispatch } from './bios-play-dispatch.mjs';
import { stepBiosPlayVoiceTick } from './bios-play-voice-tick.mjs';
import { stepBiosPlayPacketStart } from './bios-play-packet-start.mjs';
import { stepBiosPlayPacketBody } from './bios-play-packet-body.mjs';
import { stepBiosPlayVoiceEnd } from './bios-play-voice-end.mjs';
import { readBiosPlayQueue } from './bios-play-queue-read.mjs';
import { startBiosMusic } from './bios-start-music.mjs';
import { executeBiosPsgWrite } from './bios-psg-write.mjs';

// PAL BIOS interrupt music service $0C73 to $0C90. IRQ scheduling and the
// following keyboard handler are outside this routine. PSG is the caller's bus.
export function executeBiosPlayInterrupt(memory, registers, ports, maxSteps=4096) {
  let s={...registers};
  if(s.pc!==0x0c73)throw new RangeError('Expected BIOS music interrupt entry');
  for(let n=0;n<maxSteps;n++){
    if(s.pc===0x0c90)return s;
    if([0x0c73,0x0c82,0x0c89].includes(s.pc))s=stepBiosPlayDispatch(memory,s);
    else if(s.pc===0x113b)s=stepBiosPlayVoiceTick(memory,s);
    else if([0x114a,0x1151,0x1163].includes(s.pc))s=stepBiosPlayPacketStart(memory,s);
    else if([0x1166,0x116b,0x1173,0x1179,0x117e,0x1181,0x118d,0x1195,0x119d,0x11a1,0x11a7,0x11ac].includes(s.pc))s=stepBiosPlayPacketBody(memory,s);
    else if(s.pc===0x11e2)s=readBiosPlayQueue(memory,s);
    else if([0x11b0,0x11b8].includes(s.pc))s=stepBiosPlayVoiceEnd(memory,s);
    else if(s.pc===0x11c4)s=startBiosMusic(memory,s);
    else if(s.pc===0x1102)s=executeBiosPsgWrite(memory,s,ports);
    else throw new Error(`Unsupported BIOS music continuation $${s.pc.toString(16)}`);
  }
  throw new Error('BIOS music interrupt did not reach keyboard handler');
}
